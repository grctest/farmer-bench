import json, os, collections
q = json.load(open("gameplay_ux_reports/_rerun/queue.json"))
done = set()
log = "gameplay_ux_reports/_rerun/completed.log"
if os.path.exists(log):
    for line in open(log):
        if line.startswith("DONE "):
            done.add(line.strip()[5:].rstrip("/"))
rem = [i for i in q if i["target"].rstrip("/") not in done]
print("remaining", len(rem), "of", len(q))
g = collections.Counter()
for i in rem:
    parts = i["prompt"].split("/")
    key = "/".join(parts[1:3]) if len(parts) > 3 and parts[1] in ("consequences", "extra-prompts") else parts[1]
    g[key] += 1
for k, v in g.items():
    print(f"{k}: {v}")
