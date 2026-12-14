import json, math
G=json.load(open("core_plans/_work/audits_by_group.json"))
def take(name, n): return [name, G[name][:n]], G[name][n:]
chunks=[]
def add(theme, groups):
    audits=[]
    for g in groups: audits+=g
    chunks.append({"id": f"C{len(chunks)+1:02d}", "theme": theme, "audits": audits})
def split(theme, name, size):
    xs=G[name]
    for i in range(0, len(xs), size):
        add(theme, [xs[i:i+size]])
split("machinery-equipment-core","equipment",14)
split("machinery-consequences","cons-equipment",14)
split("livestock-core","animals",10); split("livestock-consequences","cons-animals",10)
split("ecology-wildlife-beneficial-pests","wildlife",5); split("ecology-beneficial-pests-weeds","beneficial",4)
# pests+weeds together
add("pests-diseases-weeds", [G["pests"], G["weeds"]])
add("manure-waste", [G["manure"]])
split("crops-entities","crops",18)
split("crops-consequences","cons-crops",22)
split("contractors","contractors",13)
split("workers","workers",12)
add("finance-credit", [G["finance"]])
add("government-programs", [G["programs"]])
add("cross-system-seams-sensors", [G["seams"], G["sensor"], G["information"]])
add("certification-competitors", [G["certification"], G["competitor"]])
add("infrastructure-energy-automation", [G["automation"], G["energy"], G["infrastructure"], G["infra"], G["logistics"]])
add("processing-perennials-inputs", [G["processing"], G["perennial"], G["input"], G["inputs"]])
split("spatial-grid","extra-spatial",16)
split("observability","extra-observability",13)
split("information-advisors","extra-information",16)
split("validity-release-evidence","extra-validity",17)
split("integrity-state","extra-integrity",15)
split("operations-clock","extra-operations",16)
split("interaction-capacity","extra-interaction",11)
split("environmental-systems","env",19)
split("sales-outlets","sales",24)
split("scenario-perspectives","scenario",23)
split("testing-probes","testing",20)
json.dump(chunks, open("core_plans/_work/chunks.json","w"), indent=0)
print(len(chunks), "chunks;", sum(len(c["audits"]) for c in chunks), "audits")
for c in chunks: print(c["id"], c["theme"], len(c["audits"]))
