# FarmBench coverage gaps — index

These documents are a **design review**, not implemented code and not part of the `lat.md/` knowledge graph. They were produced by reading only `README.md` and the non-test `lat.md/*.md` domain docs. They answer one question:

> What parts of real farming life are still missing from FarmBench, and how could we add them so that AI agents are actually exercised on them?

Scope rules followed here (from the request):

- **In scope:** work the farmer personally performs, work the farmer delegates to hired hands/foremen, crop care, animal care, farm business/operations, and everything an AI agent would need to perceive and act on.
- **Out of scope:** the farmer's home/domestic life, and succession/inheritance of the farm after the farmer's death. (FarmBench already models owner retirement, illness, and injury as *active* constraints — see `lat.md/community-welfare.md` and `lat.md/livestock.md` — those are deliberately **not** treated as gaps.)

## How to read these

Each document follows the same shape:

1. **What exists today** — linked to the exact `lat.md/` section, so you can see what is already covered and avoid rebuilding it.
2. **The gap** — the farming reality that is absent or only shallowly modelled.
3. **Why it matters for an AI agent** — the specific decision/planning skill the benchmark currently cannot measure.
4. **Implementation sketch** — state seam, system, scheduler/work-order integration, tool surface, observation, catalog data, scoring/invariants, and tests.
5. **Accelerators** — existing code/doc patterns to copy rather than invent.
6. **Acceptance signals** — how to know the gap is actually closed.

## Documents

| # | Document | Theme |
|---|---|---|
| 01 | [Overview and gap taxonomy](01-overview-and-taxonomy.md) | What the benchmark covers today; prioritised gap map |
| 02 | [Orchard, vineyard and perennial crop husbandry](02-orchard-perennial-husbandry.md) | Crop care: pruning, thinning, trellising, fruit quality, perennial lifecycle — **implemented (v1)** |
| 03 | [Vertebrate pest and wildlife crop protection](03-wildlife-crop-protection.md) | Crop care: deer, birds, rodents, rabbits; fencing, netting, repellents — **implemented (v1)** |
| 04 | [Intercropping, polyculture and cover-crop grazing](04-intercropping-and-polyculture.md) | Crop care: mixed cropping, companion planting, integrated crop-livestock — **implemented (v1)** |
| 05 | [Soil amendments and biological inputs](05-soil-amendments-and-biologicals.md) | Crop care: compost, biochar, microbial inoculants, seed treatments — **implemented (v1)** |
| 06 | [Preventive herd health and veterinary workflows](06-preventive-herd-health.md) | Animal care: diagnostics, herd health plans, lameness, quarantine workflows — **implemented (v1)** |
| 07 | [Reproductive technology and heat detection](07-reproductive-technology.md) | Animal care: AI, embryo transfer, synchronisation, pregnancy diagnosis — **implemented (v1, advanced portion)** |
| 08 | [Species-specific husbandry beyond generic herds](08-species-specific-husbandry.md) | Animal care: poultry, small ruminants, working dogs, species-specific chores — **implemented (v1)** |
| 09 | [Worker performance, coaching and delegation quality](09-worker-performance-and-delegation.md) | Delegation: worker scoring, firing, coaching, autonomy vs. micromanagement — **implemented (v1)** |
| 10 | [Emergency response playbooks](10-emergency-response-playbooks.md) | Farm operations: fire, flood, escape, spill, outage response as first-class tasks — **implemented (v1)** |
| 11 | [Farm security, theft and vandalism](11-farm-security.md) | Farm operations: patrols, lighting, alarms, recovery of stolen property — **implemented (v1)** |
| 12 | [Value-added processing and preservation](12-value-added-processing.md) | Post-harvest: cheese, butter, canning, freezing, curing, fermentation — **implemented (v1)** |
| 13 | [Whole-farm planning and enterprise budgeting](13-whole-farm-planning.md) | Strategy: annual budgets, enterprise mix, capital investment planning — **implemented (v1)** |
| 14 | [Records, logbooks and audit readiness](14-records-and-audit-readiness.md) | Operations: daily logbooks, inspection prep, document workflows — **implemented (v1)** |
| 15 | [Precision imagery and on-farm decision support](15-precision-imagery-and-decision-support.md) | Technology: satellite/drone/NDVI, on-farm weather stations, analytics — **implemented (v1)** |
| 16 | [Reconsidering explicitly excluded land domains](16-reconsidered-exclusions.md) | Scope: easements, water-quality trading, hunting leases, forestry — **implemented (v1, easements + hunting leases)** |

## Suggested implementation order

High value / low coupling first: **02, 03, 06, 09, 10, 12**. Medium: **04, 05, 07, 08, 13, 14**. Larger or scope-sensitive: **11, 15, 16**.

Every new domain must respect the cross-cutting contracts documented in `lat.md/design-decisions.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/tool-domains.md`: seed-addressed determinism, canonical system order, immutable state, bounded payloads, and bit-identical standard-rule hashes.
