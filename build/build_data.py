#!/usr/bin/env python3
"""Genera los datos de «Hanzi por piezas» a partir de las fuentes abiertas.

Salida:
  <out>/data.js          currículo ordenado: ninguna palabra antes que sus
                         caracteres, ningún carácter antes que sus piezas
  <out>/es.js            español (parcial): glosas y pistas de etimología
  <out>/strokes/NNN.js   trazos (formato Hanzi Writer) agrupados de a 32
                         caracteres, en el mismo orden del currículo

Uso (desde la raíz del proyecto):
  python -I build/build_data.py \
      --hsk sources/hsk/complete.min.json \
      --dict sources/mmah-dict/dictionary.txt \
      --graphics sources/mmah-graphics/graphics.txt \
      --pieces build/pieces.json --es build/es.json \
      --es-etymology build/es_etymology.json --out app

Solo usa la biblioteca estándar. Las fuentes se leen como datos (JSON),
nunca se ejecutan.
"""
import argparse
import collections
import datetime
import json
import os
import re
import sys
import unicodedata

IDS_BINARY = set("⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻")
IDS_TERNARY = set("⿲⿳")
UNKNOWN = "？"
UNKNOWN_FREQ = 1_000_000
SHARD = 32          # caracteres por archivo de trazos
MIN_USES = 2        # una pieza que no es carácter HSK entra si se reutiliza
EXTRA_BAND = 8      # palabras de listas HSK anteriores, fuera del temario nuevo
ATOMIC_STROKES = 3  # hasta acá un carácter se aprende entero (salvo pictofonéticos)
ATOMIC_PICTO = 5    # un pictograma simple es un dibujo: no se parte

BAND_NAMES = {
    1: "HSK 1", 2: "HSK 2", 3: "HSK 3", 4: "HSK 4", 5: "HSK 5", 6: "HSK 6",
    7: "HSK 7-9", 8: "Extra",
}
KIND_PIECE, KIND_CHAR, KIND_WORD, KIND_CHARWORD = 0, 1, 2, 3

PARTICLE_TAGS = {"u", "y"}
TONE_MARKS = {chr(0x304), chr(0x301), chr(0x30C), chr(0x300)}

# Lectura principal de los caracteres con varias lecturas, cuando el puntaje
# automático no alcanza: las palabras gramaticales casi no forman compuestos.
PRIMARY_READING = {
    "都": "dōu", "没": "méi", "还": "hái", "更": "gèng", "哪": "nǎ", "那": "nà",
    "长": "cháng", "行": "xíng", "重": "zhòng", "觉": "jué", "乐": "lè", "便": "biàn",
    "为": "wèi", "只": "zhǐ", "种": "zhǒng", "少": "shǎo", "相": "xiāng", "教": "jiāo",
    "发": "fā", "当": "dāng", "看": "kàn", "大": "dà", "会": "huì", "好": "hǎo",
    "要": "yào", "说": "shuō", "和": "hé", "给": "gěi", "分": "fēn", "中": "zhōng",
    "数": "shù", "空": "kōng", "处": "chù", "难": "nán", "几": "jǐ", "间": "jiān",
    "子": "zǐ", "合": "hé", "背": "bèi", "转": "zhuǎn", "传": "chuán", "弹": "tán",
    "朝": "cháo", "藏": "cáng", "角": "jiǎo", "降": "jiàng", "强": "qiáng", "应": "yīng",
    "将": "jiāng", "似": "sì", "答": "dá", "差": "chà", "称": "chēng", "担": "dān",
    "冲": "chōng", "地": "dì",
    # La lectura con más acepciones no siempre es la de la palabra que se estudia:
    # 喝 es «beber» (hē) antes que «gritar» (hè).
    "喝": "hē", "漂": "piāo", "累": "lèi", "脏": "zāng", "调": "tiáo", "切": "qiē",
    "趟": "tàng", "挑": "tiāo", "薄": "báo", "佛": "Fó", "吓": "xià", "塞": "sāi",
    "铺": "pū", "淋": "lín", "拽": "zhuài", "哄": "hǒng", "扛": "káng", "削": "xiāo",
    "咽": "yàn", "熨": "yùn", "驮": "tuó", "咋": "zǎ",
    # Palabras: la forma con tono neutro suele ser la de uso corriente.
    "多少": "duō shao", "起来": "qǐ lai", "告诉": "gào su", "妻子": "qī zi",
    "故事": "gù shi", "生意": "shēng yi", "本事": "běn shi", "得罪": "dé zui",
    "裁缝": "cái feng", "看好": "kàn hǎo", "利害": "lì hài", "卷子": "juàn zi",
}

# Las referencias cruzadas de la fuente suelen venir con caracteres comidos
# ("abbr. for 本" por 日本): se descartan las acepciones que son solo una referencia
# y se quitan los paréntesis que las contienen.
JUNK_MEANING = re.compile(
    r"^(?:(?:old|archaic|erhua|japanese|ancient) )?variant of |^surname |^see |^used in "
    r"|^abbr\. for |^also written |^same as ",
    re.IGNORECASE,
)
REF_PAREN = re.compile(
    r"\s*\((?:[^()]*\b(?:abbr\. for|variant of|as in|see also|same as|also written)\b[^()]*|Note:[^()]*)\)",
    re.IGNORECASE,
)


def tidy(meaning):
    """Quita los paréntesis de referencia, salvo que sean toda la acepción."""
    return REF_PAREN.sub("", meaning).strip(" ;,") or meaning


def is_proper(pinyin):
    return bool(pinyin) and pinyin[0].isupper()


def has_tone(pinyin):
    return any(ch in TONE_MARKS for ch in unicodedata.normalize("NFD", pinyin))


def parse_ids(seq):
    """Recorre una secuencia de descripción ideográfica.

    Devuelve [(hoja, ruta)], donde ruta es la tupla de índices de hijo desde
    la raíz; es el mismo sistema de rutas que usa `matches` en Make Me a Hanzi.
    """
    leaves = []
    pos = 0

    def walk(path):
        nonlocal pos
        if pos >= len(seq):
            return
        ch = seq[pos]
        pos += 1
        if ch in IDS_BINARY:
            arity = 2
        elif ch in IDS_TERNARY:
            arity = 3
        else:
            leaves.append((ch, path))
            return
        for i in range(arity):
            walk(path + (i,))

    walk(())
    return leaves


def distinct_leaves(seq, own=None):
    """Hojas distintas, en orden de aparición, sin incógnitas ni el propio carácter."""
    out = []
    for leaf, _ in parse_ids(seq or ""):
        if leaf == UNKNOWN or leaf == own or leaf in out:
            continue
        out.append(leaf)
    return out


def stroke_groups(seq, matches, own=None):
    """Para cada trazo, índice de la pieza (según distinct_leaves) o -1."""
    leaves = parse_ids(seq or "")
    order = distinct_leaves(seq, own)
    groups = []
    for match in matches or []:
        group = -1
        if match is not None:
            path = tuple(match)
            for leaf, leaf_path in leaves:
                n = min(len(path), len(leaf_path))
                if path[:n] == leaf_path[:n]:
                    if leaf in order:
                        group = order.index(leaf)
                    break
        groups.append(group)
    return groups


def clean_forms(entry):
    """Lecturas de una entrada HSK, sin ruido: [[pinyin, [acepciones], trad, clasif]]."""
    kept = []
    for form in entry["f"]:
        meanings = [m.strip() for m in form.get("m", []) if m.strip()]
        real = []
        for m in meanings:
            if JUNK_MEANING.search(m):
                continue
            t = tidy(m)
            low = t.lower()
            if t and not any(x.lower() == low or x.lower().startswith(low + " (") for x in real):
                real.append(t)
        if real:
            kept.append([form["i"]["y"], real, form.get("t") or "", form.get("c") or []])
    if not kept:
        for form in entry["f"]:
            meanings = [m.strip() for m in form.get("m", []) if m.strip()]
            if meanings:
                kept.append([form["i"]["y"], meanings, form.get("t") or "", form.get("c") or []])
    return kept


def order_forms(word, info, seen_py, seen_trad):
    """Ordena las lecturas (principal primero) y une las que comparten pinyin.

    Puntaje: cantidad de acepciones, uso de esa lectura en palabras y uso de esa
    forma tradicional en palabras (后 = 後 «después» antes que 后 «emperatriz»).
    Las partículas priorizan el tono neutro; los nombres propios van al final.
    PRIMARY_READING decide a mano los casos en que el puntaje se equivoca.
    """
    forms = info["forms"]
    if len(forms) > 1:
        total_m = sum(len(f[1]) for f in forms) or 1
        pys = {f[0].lower() for f in forms}
        trads = {f[2] for f in forms}
        total_py = sum(seen_py.get(p, 0) for p in pys) or 1
        total_tr = sum(seen_trad.get(t, 0) for t in trads) or 1
        particle = bool(PARTICLE_TAGS & set(info["entry"].get("p") or []))
        forced = PRIMARY_READING.get(word)

        def score(form):
            value = 0.45 * len(form[1]) / total_m
            value += 0.30 * seen_py.get(form[0].lower(), 0) / total_py
            value += 0.25 * (seen_trad.get(form[2], 0) / total_tr if len(trads) > 1 else 1 / len(trads))
            if particle and not has_tone(form[0]):
                value += 1
            if forced and form[0] == forced:
                value += 2
            return value

        # los nombres propios van al final, salvo que sean la lectura elegida a mano (佛 Fó)
        forms.sort(key=lambda f: (is_proper(f[0]) and f[0] != forced, -score(f)))
    merged = []
    for py, meanings, trad, cls in forms:
        for item in merged:
            if item[0] == py:
                for m in meanings:
                    low = m.lower()
                    if not any(x.lower() == low or x.lower().startswith(low + " (") for x in item[1]):
                        item[1].append(m)
                item[3].extend(c for c in cls if c not in item[3])
                break
        else:
            merged.append([py, list(meanings), trad, list(cls)])
    for item in merged:
        del item[1][8:]
    info["forms"] = merged


def split_definition(text):
    return [part.strip() for part in (text or "").split(";") if part.strip()]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--hsk", required=True)
    ap.add_argument("--dict", required=True, dest="dict_path")
    ap.add_argument("--graphics", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--pieces", help="JSON con glosas curadas de piezas: {hanzi: {py, en, es}}")
    ap.add_argument("--es", help="JSON con glosas en español: {hanzi: texto}")
    ap.add_argument("--es-etymology", help="JSON con pistas de etimología en español: {hanzi: texto}")
    ap.add_argument("--no-write", action="store_true", help="solo imprime el diagnóstico")
    ap.add_argument("--show", type=int, default=40, help="cuántos ítems iniciales mostrar")
    ap.add_argument("--dump-band", type=int,
                    help="lista los ítems de una etapa; con * los que faltan traducir")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    # ---------- fuentes ----------
    with open(args.hsk, encoding="utf-8") as fh:
        hsk = json.load(fh)
    mmah = {}
    with open(args.dict_path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                obj = json.loads(line)
                mmah[obj["character"]] = obj
    pieces_tbl = {}
    if args.pieces:
        with open(args.pieces, encoding="utf-8") as fh:
            pieces_tbl = json.load(fh)
        for ch, row in pieces_tbl.items():
            entry = mmah.setdefault(ch, {"character": ch, "pinyin": [], "decomposition": UNKNOWN})
            if row.get("en"):
                entry["definition"] = row["en"]
            if row.get("py"):
                entry["pinyin"] = [row["py"]]
    es_tbl = {}
    if args.es:
        with open(args.es, encoding="utf-8") as fh:
            es_tbl = json.load(fh)
    for ch, row in pieces_tbl.items():
        if row.get("es"):
            es_tbl.setdefault(ch, row["es"])
    ety_tbl = {}
    if args.es_etymology:
        with open(args.es_etymology, encoding="utf-8") as fh:
            ety_tbl = json.load(fh)
    graphics = {}
    with open(args.graphics, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                obj = json.loads(line)
                graphics[obj["character"]] = obj

    words = {}
    for idx, entry in enumerate(hsk):
        levels = {"t": 0, "n": 0, "o": 0}
        for tag in entry.get("l", []):
            levels[tag[0]] = int(tag[1:])
        words[entry["s"]] = {
            "entry": entry, "idx": idx, "levels": levels,
            "band": levels["t"] or EXTRA_BAND,       # t = «newest»: temario HSK 3.0 de 2026
            "q": entry.get("q", UNKNOWN_FREQ),
            "forms": clean_forms(entry),
        }

    # ---------- lecturas y formas en contexto (pesadas por frecuencia) ----------
    curr_chars = set()
    char_level = {}                                            # menor nivel nuevo
    readings = collections.defaultdict(collections.Counter)    # carácter -> lectura -> peso
    trad_use = collections.defaultdict(collections.Counter)    # carácter -> forma tradicional -> peso
    for word, info in words.items():
        lvl = info["levels"]["t"]
        for ch in word:
            curr_chars.add(ch)
            if lvl and (ch not in char_level or lvl < char_level[ch]):
                char_level[ch] = lvl
        if len(word) == 1:
            continue
        order_forms(word, info, {}, {})
        if not info["forms"]:
            continue
        weight = 1 / (info["q"] ** 0.5)
        py, _, trad, _ = info["forms"][0]
        syl = py.split()
        if len(syl) == len(word):
            for ch, s in zip(word, syl):
                if s.lower() != "r":
                    readings[ch][s.lower()] += weight
        if len(trad) == len(word):
            for ch, t in zip(word, trad):
                trad_use[ch][t] += weight
    for word, info in words.items():
        if len(word) == 1:
            order_forms(word, info, readings.get(word, {}), trad_use.get(word, {}))

    # ---------- piezas: carácter HSK, o componente reutilizado ----------
    def is_atomic(ch):
        info = mmah.get(ch) or {}
        ety = (info.get("etymology") or {}).get("type")
        n = len(graphics[ch]["strokes"]) if ch in graphics else 99
        if n <= ATOMIC_STROKES and ety != "pictophonetic":
            return True
        return ety == "pictographic" and n <= ATOMIC_PICTO

    def leaves_of(ch):
        info = mmah.get(ch)
        if not info or is_atomic(ch):
            return []
        seq = info.get("decomposition") or ""
        if seq.startswith(UNKNOWN):
            return []
        return distinct_leaves(seq, ch)

    items = set(curr_chars)
    while True:
        uses = collections.Counter()
        for ch in items:
            for leaf in leaves_of(ch):
                uses[leaf] += 1
        new = {
            leaf for leaf, n in uses.items()
            if n >= MIN_USES and leaf not in items
            and leaf in mmah and mmah[leaf].get("definition")
        }
        if not new:
            break
        items |= new

    def deps_of(key):
        if len(key) > 1:
            out = []
            for ch in key:
                if ch not in out:
                    out.append(ch)
            return out
        return [leaf for leaf in leaves_of(key) if leaf in items]

    # ---------- orden: frecuencia dentro de cada nivel, dependencias primero ----------
    order, pos, band_of = [], {}, {}

    def emit(key, band, stack):
        if key in pos or key in stack:
            return
        stack.add(key)
        for dep in deps_of(key):
            emit(dep, band, stack)
        stack.discard(key)
        pos[key] = len(order)
        order.append(key)
        band_of[key] = band

    for band in range(1, EXTRA_BAND + 1):
        targets = [w for w, info in words.items() if info["band"] == band]
        targets.sort(key=lambda w: (words[w]["q"], words[w]["idx"]))
        for word in targets:
            emit(word, band, set())

    for key in order:                                  # el invariante del método
        for dep in deps_of(key):
            assert pos[dep] < pos[key], f"{dep} debería ir antes que {key}"

    # ---------- registros ----------
    records = []
    stats = collections.defaultdict(collections.Counter)
    no_gloss = []
    for key in order:
        band = band_of[key]
        extra = {}
        if len(key) > 1:
            info, kind = words[key], KIND_WORD
        elif key in words:
            info, kind = words[key], KIND_CHARWORD
        elif key in curr_chars:
            info, kind = None, KIND_CHAR
        else:
            info, kind = None, KIND_PIECE
        entry = mmah.get(key) or {}

        if info is not None:
            forms = info["forms"]
            level = info["levels"]["t"]
            pinyin = forms[0][0] if forms else ""
            gloss = forms[0][1] if forms else []
            if len(key) == 1 and gloss and all(JUNK_MEANING.search(m) for m in gloss):
                gloss = split_definition(entry.get("definition")) or gloss
            if forms and forms[0][2] and forms[0][2] != key:
                extra["t"] = forms[0][2]
            if forms and forms[0][3]:
                extra["c"] = forms[0][3]
            if len(forms) > 1:
                extra["f"] = [[f[0], f[1]] for f in forms[1:]]
            if info["entry"].get("p"):
                extra["p"] = info["entry"]["p"]
            if info["q"] < UNKNOWN_FREQ:
                extra["q"] = info["q"]
            if not level:
                extra["o"] = [info["levels"]["n"], info["levels"]["o"]]
        else:
            level = char_level.get(key, 0)
            base = [p for p in entry.get("pinyin", []) if p]
            ctx = [r for r, _ in readings[key].most_common()] if key in readings else []
            # la lectura en contexto manda, salvo que sea solo un tono neutro (萝卜 luó bo)
            pys = ctx or base
            if pys and not has_tone(pys[0]):
                toned = [r for r in pys + base if has_tone(r)]
                if toned:
                    pys = [toned[0]] + [r for r in pys if r != toned[0]]
            pinyin = pys[0] if pys else ""
            if len(pys) > 1:
                extra["r"] = pys[1:4]
            gloss = split_definition(entry.get("definition"))
            if not gloss:
                no_gloss.append(key)

        if len(key) == 1:
            # Para los caracteres que solo aparecen dentro de palabras, manda el uso en contexto.
            if (info is None or not forms or not forms[0][2]) and trad_use.get(key):
                trad = trad_use[key].most_common(1)[0][0]
                if trad != key:
                    extra['t'] = trad
            seq = entry.get("decomposition") or ""
            if seq and not seq.startswith(UNKNOWN) and not is_atomic(key):
                extra["d"] = seq
            ety = entry.get("etymology")
            if ety:
                code = {"ideographic": "i", "pictographic": "p", "pictophonetic": "f"}.get(ety.get("type"), "")
                extra["e"] = [code, ety.get("hint") or "", ety.get("semantic") or "", ety.get("phonetic") or ""]

        record = [key, kind, level, band, pinyin, gloss, [pos[d] for d in deps_of(key)]]
        if extra:
            record.append(extra)
        records.append(record)
        stats[band][kind] += 1
        if len(key) == 1 and level and level > band:
            stats[band]["adelantados"] += 1

    single = [key for key in order if len(key) == 1]
    missing_strokes = [ch for ch in single if ch not in graphics]
    traditional = {
        trad for rec in records if len(rec) > 7 and rec[7].get("t")
        for ch, trad in zip(rec[0], rec[7]["t"]) if ch != trad
    }
    trad_only = sorted((traditional & graphics.keys()) - set(single))

    # ---------- diagnóstico ----------
    print(f"entradas HSK: {len(words)}  ·  caracteres en palabras: {len(curr_chars)}  ·  ítems: {len(order)}")
    print("etapa       palabras  car+pal  caracteres  piezas   total   adelantados")
    for band in range(1, EXTRA_BAND + 1):
        c = stats[band]
        total = c[0] + c[1] + c[2] + c[3]
        print(f"{BAND_NAMES[band]:<10} {c[2]:>9} {c[3]:>8} {c[1]:>11} {c[0]:>7} {total:>7} {c['adelantados']:>13}")
    print("sin glosa:", len(no_gloss), "".join(no_gloss[:60]))
    print("sin trazos:", len(missing_strokes), "".join(missing_strokes[:80]))
    print(f"tradicionales únicos: {len(traditional & graphics.keys())} con trazos "
          f"({len(trad_only)} nuevos), {len(traditional - graphics.keys())} sin trazos")
    kinds = "pcWC"
    for i, rec in enumerate(records[: args.show]):
        deps = " ".join(order[d] for d in rec[6])
        print(f"{i:>4} {kinds[rec[1]]} e{rec[3]} n{rec[2]} {rec[0]:<4} {rec[4]:<12} {'; '.join(rec[5])[:50]:<52} <- {deps}")
    # pista de etimología de cada ítem que la tiene (la que se traduce en --es-etymology)
    hints = {rec[0]: rec[7]["e"][1] for rec in records if len(rec) > 7 and rec[7].get("e") and rec[7]["e"][1]}
    if args.dump_band:
        for rec in records:
            if rec[3] != args.dump_band:
                continue
            if rec[1] != KIND_PIECE:
                mark = "" if rec[0] in es_tbl else "* "
                print(f"{mark}{rec[0]} {rec[4]}: {'; '.join(rec[5][:4])}")
            if rec[0] in hints and rec[0] not in ety_tbl:
                print(f"* {rec[0]} pista: {hints[rec[0]]}")

    if args.no_write:
        return

    # ---------- escritura ----------
    os.makedirs(args.out, exist_ok=True)
    meta = {
        "v": 1,
        "built": datetime.date.today().isoformat(),
        "bands": [BAND_NAMES[b] for b in range(1, EXTRA_BAND + 1)],
        "shard": SHARD,
        "tradStrokes": {ch: f"{i // SHARD:03d}" for i, ch in enumerate(trad_only)},
        "missingStrokes": missing_strokes,
        "counts": {str(b): sum(stats[b][k] for k in range(4)) for b in range(1, EXTRA_BAND + 1)},
    }
    data_path = os.path.join(args.out, "data.js")
    with open(data_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("// Generado por build/build_data.py. No editar a mano.\n")
        fh.write("window.HP_DATA=" + json.dumps(meta, ensure_ascii=False, separators=(",", ":"))[:-1])
        fh.write(',"items":[\n')
        for i, rec in enumerate(records):
            fh.write(json.dumps(rec, ensure_ascii=False, separators=(",", ":")))
            fh.write(",\n" if i < len(records) - 1 else "\n")
        fh.write("]};\n")

    # es.js: {"g": glosas, "e": pistas de etimología}, una entrada por renglón
    es_out = {key: es_tbl[key] for key in order if key in es_tbl}
    ety_out = {key: ety_tbl[key] for key in order if key in ety_tbl and key in hints}

    def write_map(fh, table):
        keys = list(table)
        for i, key in enumerate(keys):
            fh.write(json.dumps(key, ensure_ascii=False) + ":" + json.dumps(table[key], ensure_ascii=False))
            fh.write(",\n" if i < len(keys) - 1 else "\n")

    with open(os.path.join(args.out, "es.js"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write("// Generado por build/build_data.py. No editar a mano.\n")
        fh.write('window.HP_ES={"g":{\n')
        write_map(fh, es_out)
        fh.write('},"e":{\n')
        write_map(fh, ety_out)
        fh.write("}};\n")
    unknown_es = [k for k in es_tbl if k not in pos]
    print(f"glosas en español: {len(es_out)} de {len(order)} ítems"
          + (f" (sin ítem: {''.join(unknown_es[:30])})" if unknown_es else ""))
    unknown_ety = [k for k in ety_tbl if k not in hints]
    print(f"pistas de etimología en español: {len(ety_out)} de {len(hints)}"
          + (f" (sin pista que traducir: {''.join(unknown_ety[:30])})" if unknown_ety else ""))

    def write_strokes(folder, characters):
        stroke_dir = os.path.join(args.out, folder)
        os.makedirs(stroke_dir, exist_ok=True)
        total_bytes = 0
        for i, start in enumerate(range(0, len(characters), SHARD)):
            chunk = {}
            for ch in characters[start:start + SHARD]:
                g = graphics.get(ch)
                if not g:
                    continue
                entry = mmah.get(ch) or {}
                chunk[ch] = {
                    "s": g["strokes"],
                    "m": g["medians"],
                    "g": stroke_groups(entry.get("decomposition"), entry.get("matches"), ch),
                }
            ident = i if folder == 'strokes' else f'{i:03d}'
            body = "HP_STROKES(%s,%s);\n" % (json.dumps(ident), json.dumps(chunk, ensure_ascii=False, separators=(",", ":")))
            with open(os.path.join(stroke_dir, "%03d.js" % i), "w", encoding="utf-8", newline="\n") as fh:
                fh.write(body)
            total_bytes += len(body.encode("utf-8"))
        shards = (len(characters) + SHARD - 1) // SHARD
        for name in os.listdir(stroke_dir):
            if re.fullmatch(r"\d{3}\.js", name) and int(name[:3]) >= shards:
                os.remove(os.path.join(stroke_dir, name))
        print(f"{folder}: {shards} archivos de trazos ({total_bytes/1e6:.2f} MB)")

    print(f"escrito {data_path} ({os.path.getsize(data_path)/1e6:.2f} MB)")
    write_strokes('strokes', single)
    write_strokes('strokes-traditional', trad_only)


if __name__ == "__main__":
    main()
