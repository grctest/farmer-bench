import json, os, collections
q = json.load(open("gameplay_ux_reports/_rerun/queue.json"))
done = set()
log = "gameplay_ux_reports/_rerun/prompt_update/completed.log"
if os.path.exists(log):
    for line in open(log):
        if line.startswith("DONE "):
            done.add(line.strip()[5:].rstrip("/"))
rem = [i for i in q if i["prompt"].rstrip("/") not in done]
print("remaining", len(rem), "of", len(q))
for k, v in collections.Counter(i["category"] for i in rem).items():
    print(f"{k}: {v}")
