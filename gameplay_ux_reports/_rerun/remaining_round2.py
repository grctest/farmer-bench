import json, os, collections
q = json.load(open("gameplay_ux_reports/_rerun/queue-round2.json"))
done = set()
log = "gameplay_ux_reports/_rerun/completed-round2.log"
if os.path.exists(log):
    for line in open(log):
        if line.startswith("DONE "):
            done.add(line.strip()[5:].rstrip("/"))
rem = [i for i in q if i["target"].rstrip("/") not in done]
print("remaining", len(rem), "of", len(q))
g = collections.Counter(i["category"] for i in rem)
for k, v in g.items():
    print(f"{k}: {v}")
