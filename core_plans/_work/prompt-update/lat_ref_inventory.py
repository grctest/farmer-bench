import os, re, glob, json, collections

# 1. index current lat.md sections
files = glob.glob("lat.md/*.md")
sections = {}          # file -> set of heading names
hier = {}              # file -> set of hierarchical ids "A#B"
for f in files:
    name = os.path.relpath(f, "lat.md")
    stack = []
    names = set(); hs = set()
    for line in open(f, encoding="utf-8"):
        m = re.match(r"^(#{1,6})\s+(.*?)\s*$", line)
        if not m: continue
        depth = len(m.group(1)); title = m.group(2).strip()
        # strip trailing anchors / code
        stack = stack[: depth-1] + [title]
        names.add(title)
        hs.add("#".join(stack))
    sections[name] = names
    hier[name] = hs

# 2. extract references from prompts
ref_re = re.compile(r"lat\.md/([A-Za-z0-9_.-]+\.md)((?:#[^`\n)]+)*)")
invent = collections.defaultdict(list)   # key -> prompt paths
unresolved = collections.defaultdict(list)
for p in glob.glob("prompts/**/*.md", recursive=True):
    if os.path.basename(p) == "README.md": continue
    text = open(p, encoding="utf-8").read()
    for m in ref_re.finditer(text):
        fname = m.group(1)
        frag = m.group(2) or ""
        key = f"lat.md/{fname}{frag}"
        invent[key].append(p)
        if fname not in sections:
            unresolved[key].append(p); continue
        parts = [x.strip() for x in frag.lstrip("#").split("#") if x.strip()]
        if not parts: continue
        if "#".join(parts) in hier[fname]: continue
        if parts[-1] in sections[fname]: continue
        unresolved[key].append(p)

print("distinct refs:", len(invent))
print("unresolved distinct:", len(unresolved), "occurrences:", sum(len(v) for v in unresolved.values()))
for k, v in sorted(unresolved.items(), key=lambda kv: -len(kv[1]))[:25]:
    print(len(v), k)
json.dump({k: v for k, v in unresolved.items()}, open("core_plans/_work/prompt-update/unresolved.json","w"), indent=0)
