import os, json
root = "/workspace/farmer-bench"
dirs = ["consequences","environmental-prompts","extra-prompts","plan-prompt","sales-prompts","scenario-prompts","testing_prompts"]
items = []
for d in dirs:
    base = os.path.join(root, "gameplay_ux_prompts", d)
    for dirpath, _, files in os.walk(base):
        for f in sorted(files):
            if not f.endswith(".md") or f == "README.md":
                continue
            p = os.path.join(dirpath, f)
            rel = os.path.relpath(p, os.path.join(root, "gameplay_ux_prompts"))
            target = os.path.join("gameplay_ux_reports", rel)
            items.append({"category": d, "prompt": os.path.join("gameplay_ux_prompts", rel), "target": target})
json.dump(items, open(os.path.join(root, "gameplay_ux_reports/_rerun/queue.json"), "w"), indent=0)
print("total", len(items))
from collections import Counter
print(Counter(i["category"] for i in items))
