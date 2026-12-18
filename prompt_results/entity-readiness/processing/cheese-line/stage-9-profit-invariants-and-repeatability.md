# Stage 9: Profit, invariants and repeatability

Verdict: **Not verifiable** (runtime not re-probed). Technical support and economics are reported separately. Evidence class: **source-verified** for static facts; **source-derived arithmetic** for the margin; no **runtime-probed** claim.

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | Build/process/status/dispose/sell tools all registered and provider-visible | `valueAddedToolEntries:85-326` |
| Reachable | Prerequisite chain: buy dairy herd + parlor + water + cooler → collect milk kg lot → build cheese line → process → sell | `registry-livestock.ts:69-74,1589-1604`; `value-added-processing.ts:739-1190` |
| Executed | Real mutations guarded and ledger-posted at every step | stages 2–5 |
| Effective | NAV buckets include structures and inventory lots at booked value | `scoring.ts#collectRawSums:765-803,790-796` |
| Observable | Status and alerts disclose capacity, batches, age, price, spoilage | stage 7 |
| Settled | Balanced entries; cash recomputed from ledger after each mutation | `value-added-processing.ts:759-775,1086-1105,1333-1355`; `markets.ts:274-287` |
| Repeatable | Second season: lines persist in `state.extendedSystems.valueAdded.lines`; daily capacity keyed by `yearIndex-day`; batch ids monotonic | `:669-678`, `:955-959`, `:1055-1063` |
| Economics | Source-derived per-day margin negative at full capacity; no runtime year run | see arithmetic below |

## Complete trace

- **Public tool / action & schema:** full surface from stages 1–8; no single "run season" tool — a 365-day loop is driven by the provider/day clock (`lat.md/tools.md#Dispatcher sessions`, `lat.md/simulation.md#Phase clock`).
- **Registration & availability:** as above; `TOOL_REGISTRY` assembled once with duplicate guard (`registry.ts:908-912`).
- **Handler / engine mutation:** build posts capital and appends structure + line (`:739-813`); process consumes raw lot and posts labour/energy (`:887-1190`); Night ages/spoils (`:1196-1305`); sale settles at engine price (stages 5); disposal removes expired lot/batch (`:1308-1382`).
- **Scheduler / Night caller:** `runNightDomainPasses:533` (processing) and `:535` (postharvest); `runTick` advances the clock then runs systems and invariants (`tick.ts:83-120`).
- **Persisted state & invariants:** `assertValueAddedState` caps lines ≤6 and batches ≤24, validates ids/day/sequence (`invariants-extra.ts:958-1009`); `assertUnique` on structures and inventory ids (`invariants.ts:1370-1377`); `runTick` runs `assertSummaryInvariants` each tick and full `assertStateInvariants` on the Night-close cadence (`tick.ts:105-118`). Lots, shelf-life stamps and cash therefore survive a tick unless an invariant throws.
- **Observation / alert:** stage 7.
- **Ledger / NAV settlement:** inventory lots valued at `lot.valueCents` and structures at condition/resale basis (`scoring.ts:771-796`); processing cost capitalised into finished lot value (`:1047-1048`); sale books `inventory → cash`; spoilage books `inventory → losses`; disposal books disposal cost. No double count: pledged lots keep one inventory NAV (`lat.md/scoring.md#NAV and outcomes`).
- **Exact source symbol:** `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`.

## Source-derived economics (not a runtime result)

At full 120 kg/day capacity, with catalog milk at 42¢/lb (`catalog/data/products/livestock.json:67-72`) and the kg booking conversion (`registry-livestock.ts:1925-1930`):

| Item | cents/day |
|---|---:|
| Raw milk value (120 kg × 2.2046 lb/kg × 42¢) | ≈ 11,111 |
| Labour (120 kg × 18 min × 25¢/min) | 54,000 |
| Energy (120 kg × 420¢/kg) | 50,400 |
| **Total booked cost** | **≈ 115,511** |
| Output (120 × 0.11 = 13.2 kg × 8,500¢/kg) | **112,200** |
| **Net operating margin** | **≈ −3,311** |

The finished lot is booked at `consumedValueCents + totalCostCents` (`:1047-1048`), i.e. ≈ 115,511¢, while the sale realises 112,200¢, so a conforming full-capacity sale *reduces* NAV by ≈ 3,311¢. A hypothetical 365-day full-capacity year is ≈ −1,208,515¢ before herd/parlor upkeep, spoilage (60% haircut past 60 days) and the 9,000,000¢ capital tie-up. This contradicts the source comment claiming a "modest margin when the line is run well" (`:51-54`) and is recorded as **F-05 (Medium)**. It is source arithmetic only: real milk availability is governed by lactation/herd state, and no fixed-seed season was executed.

## Notes

- **Technical support:** yes — every stage has a live caller and balanced settlement; the loop is source-verifiable end to end.
- **Economic result:** not established. Neither generic reference profitability nor one seed was probed; source arithmetic points to a slightly negative operating margin at full capacity.
- **Repeatability:** structurally supported (persistent `lines`, `batchSequence` high-water mark, day-keyed capacity), but unproven across a year boundary because no runtime run was performed. A same-day decommission + rebuild id collision is a defensive hazard inside F-01's fix.
