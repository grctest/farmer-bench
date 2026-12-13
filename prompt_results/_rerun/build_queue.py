import os, re, json
root = "/workspace/farmer-bench"
dirs = ["consequences","environmental-prompts","extra-prompts","plan-prompt","sales-prompts","scenario-prompts","testing_prompts"]
items = []
missing = []
for d in dirs:
    base = os.path.join(root, "prompts", d)
    for dirpath, _, files in os.walk(base):
        for f in sorted(files):
            if not f.endswith(".md") or f == "README.md":
                continue
            p = os.path.join(dirpath, f)
            txt = open(p, encoding="utf-8").read()
            paths = re.findall(r"`(prompt_results/[^`]+)`", txt)
            target = None
            for cand in paths:
                cand = cand.rstrip("/")
                if "<" in cand or ">" in cand:
                    continue
                target = cand
                break
            rel = os.path.relpath(p, root)
            if target is None:
                missing.append(rel)
                target = ""
            items.append({"category": d, "prompt": rel, "target": target})
json.dump(items, open("/workspace/farmer-bench/prompt_results/_rerun/queue.json","w"), indent=0)
print("total", len(items), "missing target", len(missing))
from collections import Counter
print(Counter(i["category"] for i in items))
for m in missing[:40]:
    print("MISSING:", m)
