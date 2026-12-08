"""Read-only Korean copy review for Sailor Chronicle; never rewrites game files."""
import argparse
import collections
import html
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess

VERSION = "1.0"
ROOT = Path(__file__).resolve().parents[1]
PROTECTED = (
    "세일러 문", "세일러 치비 문", "세일러 갤럭시아", "세일러 새턴",
    "세일러 우라누스", "세일러 넵튠", "세일러 플루토", "퀸 세레니티",
    "네오 퀸 세레니티", "실버 밀레니엄", "크리스탈 도쿄",
    "갤럭시 콜드론", "스타 시드", "은수정", "골든 크리스탈",
    "특수 크리스탈", "섀도우 갤럭티카", "다크 킹덤", "데스 버스터즈",
    "블랙 문", "데드 문 서커스", "카오스", "세일러 전사",
    "수호성", "수호자 공명도", "집단무의식", "성계", "정신 에너지",
    "성계 에너지", "크리스탈 에너지", "공용 에너지",
    "전력 등급", "전사 육성", "세일러 크로니클",
)
HANGUL = re.compile(r"[가-힣]")
# Only recommendations, including these stylistic patterns; never mutate source.
STYLE = {
    "축적을 진행합니다": "축적합니다",
    "연구를 진행합니다": "연구합니다",
    "절멸이 되었습니다": "절멸했습니다",
    "각성 하였습니다": "각성했습니다",
    "형성 되었습니다": "형성되었습니다",
    "발생 하였습니다": "발생했습니다",
}

# Acorn parses JavaScript rather than guessing quote boundaries with regular expressions.
# Read via stdin, without evaluating any game code.
JS_EXTRACT = r"""
const fs = require('node:fs');
const acorn = require('acorn');
const input = fs.readFileSync(0, 'utf8');
const ast = acorn.parse(input, {ecmaVersion:'latest',sourceType:'script',locations:true});
const out = [];
function walk(node, parent, key) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const child of node) walk(child,parent,key); return; }
  if (node.type === 'Literal' && typeof node.value === 'string' &&
      !(parent?.type === 'Property' && key === 'key' && !parent.computed)) {
    out.push({text:node.value,line:node.loc.start.line});
  } else if (node.type === 'TemplateLiteral') {
    const text = node.quasis.map(q=>q.value.cooked ?? q.value.raw).join('⟪값⟫');
    out.push({text,line:node.loc.start.line});
  }
  for (const [k,v] of Object.entries(node)) {
    if (['loc','start','end','raw','quasis'].includes(k) || (node.type === 'Literal' && k === 'value')) continue;
    if (v && typeof v === 'object') walk(v,node,k);
  }
}
walk(ast,null,'');
process.stdout.write(JSON.stringify(out));
"""

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.texts = []
        self.scripts = []
        self.script_line = None
        self.skip = None

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.script_line = self.getpos()[0]
        if tag in ("style", "script"):
            self.skip = tag
            return
        for key, val in attrs:
            if key in ("title", "aria-label", "placeholder", "alt") and val:
                self.texts.append((self.getpos()[0], val))

    def handle_endtag(self, tag):
        if tag == self.skip:
            self.skip = None
            self.script_line = None

    def handle_data(self, data):
        if self.skip == "script":
            self.scripts.append((self.script_line, data))
        elif not self.skip:
            self.texts.append((self.getpos()[0], data))

def extract(source):
    page = Page()
    page.feed(source)
    yield from page.texts
    for line, script in page.scripts:
        result = subprocess.run(
            ["node", "-e", JS_EXTRACT], input=script, text=True,
            encoding="utf-8", capture_output=True, cwd=ROOT, check=True,
        )
        for entry in json.loads(result.stdout):
            raw = entry["text"]
            offset = line + entry["line"] - 1
            if "<" in raw and re.search(r"</?[a-zA-Z][^>]*>", raw):
                fragment = Page()
                fragment.feed(raw)
                for inner_line, value in fragment.texts:
                    yield offset + inner_line - 1, value
            else:
                yield offset, raw

def candidate(text):
    text = text.strip()
    if not text or len(text) > 500 or len(HANGUL.findall(text)) < 5:
        return False
    if "⟪값⟫" in text or re.search(r"https?://|[{}<>]|\\[a-z]", text):
        return False
    # Short single-word identifiers and name pools are not prose.
    return bool(re.search(r"\s|(?:습니다|했다|한다|된다|이다|세요|해요)[.!?]?$", text))

def compact(text):
    return re.sub(r"\s+", "", text)

def preserves_terms(original, proposed):
    return all(original.count(term) == proposed.count(term) for term in PROTECTED)

def review_line(kiwi, text):
    suggestions = []
    spaced = kiwi.space(text)
    if spaced != text and compact(spaced) == compact(text) and preserves_terms(text, spaced):
        suggestions.append(("띄어쓰기 후보", spaced))
    for before, after in STYLE.items():
        if before in text:
            edited = text.replace(before, after)
            if preserves_terms(text, edited):
                suggestions.append(("문맥 검토 후보", edited))
    return suggestions

def md(text):
    # Escape markup and Markdown table separators in rendered GitHub summaries.
    return html.escape(text).replace("|", "&#124;").replace("\n", " ")

def self_test():
    class FakeKiwi:
        def space(self, text):
            return {"생명체가탄생했습니다.": "생명체가 탄생했습니다.",
                    "스타 시드가 보존됩니다.": "스타시드가 보존됩니다.",
                    "전력 100 상승": "전력 200 상승"}.get(text, text)
    k = FakeKiwi()
    assert review_line(k, "생명체가탄생했습니다.") == [("띄어쓰기 후보", "생명체가 탄생했습니다.")]
    assert not review_line(k, "스타 시드가 보존됩니다.")
    assert not review_line(k, "전력 100 상승")
    assert review_line(k, "정신 에너지 축적을 진행합니다.")[0][1] == "정신 에너지 축적합니다."
    assert not candidate("제우스")
    assert not candidate("⟪값⟫ 행성이 소실되었습니다.")
    sample = "<p>천체 관측 안내</p><script>const x='생명체가 탄생했습니다.'; const y=\x60<div>문명이 발전했습니다.</div>\x60; const obj={text:'천체가 관측되었습니다.'};</script>"
    found = [v for _, v in extract(sample)]
    assert all(t in found for t in ["천체 관측 안내", "생명체가 탄생했습니다.", "문명이 발전했습니다.", "천체가 관측되었습니다."])
    print("7 self-checks passed")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--output", default="kiwi-review")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    import kiwipiepy
    from kiwipiepy import Kiwi
    kiwi = Kiwi(num_workers=1)
    for term in PROTECTED:
        kiwi.add_user_word(term, "NNP", 5)
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    occurrences = collections.defaultdict(set)
    for line, raw in extract(source):
        for value in raw.splitlines():
            text = value.strip()
            if candidate(text):
                occurrences[text].add(line)
    if not occurrences:
        raise RuntimeError("No Korean prose extracted; check parser or source")
    rows = []
    for text, lines in occurrences.items():
        for kind, proposed in review_line(kiwi, text):
            rows.append({"lines": sorted(lines), "kind": kind, "original": text, "suggestion": proposed})
    rows.sort(key=lambda row: (row["lines"][0], row["kind"], row["original"]))
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    (output / "report.json").write_text(json.dumps(
        {"review_version": VERSION, "kiwi": kiwipiepy.__version__, "reviewed": len(occurrences), "suggestions": rows},
        ensure_ascii=False, indent=2), encoding="utf-8")
    header = [
        "# 세일러 크로니클 한국어 문구 검수",
        "",
        f"- Kiwi: {kiwipiepy.__version__} / 검수 도구: {VERSION}",
        f"- 검수 문구: {len(occurrences):,}개 / 교정 후보: {len(rows):,}개",
        "- 후보는 오류 확정이 아닙니다. 원본 코드는 수정하지 않습니다.",
        "- 동적 문자열 전체와 사용자 세이브는 검사하지 않습니다. 일부 단편·고유명 후보가 포함될 수 있습니다.",
        "",
        "| index.html 줄 | 구분 | 기존 | 제안 |",
        "|---|---|---|---|",
    ]
    def row_line(row):
        return "| " + " | ".join([", ".join(map(str, row["lines"])), row["kind"], md(row["original"]), md(row["suggestion"])]) + " |"
    table = [row_line(row) for row in rows]
    (output / "report.md").write_text("\n".join(header + table) + "\n", encoding="utf-8")
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("\n".join(header + table[:50]) + "\n\n전체 결과는 kiwi-review 아티팩트에서 확인할 수 있습니다.\n")
    print(f"Reviewed {len(occurrences)} unique phrases; {len(rows)} suggestions.")

if __name__ == "__main__":
    main()
