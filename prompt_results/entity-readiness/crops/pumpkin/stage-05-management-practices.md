# Stage 5 — Management practices: best and worst

**Stage question:** Do the pumpkin interventions (seedbed prep, seeding depth/downforce, residue plan, scouting, label/PHI/REI, pollination contract, hand-picking) change persisted state, and do the worst cases (wet/frozen seedbed, untrafficable field, bad calibration, spraying beside hives) fail safely and recoverably?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | plant/spray/manage_harvest/manage_bees tools |
| Reachable | PASS | source-verified | prerequisites are state-derived and reported |
| Executed | PASS (source) | source-verified | plant/spray/harvest handlers mutate state |
| Effective | PASS | source-verified | depth, trafficability, PHI, bee hazard, hand labour all price |
| Observable & recoverable | PASS | source-verified | blocked orders stay proposed/queued with enabling tools |
| Settled & durable | PASS | source-verified | stand, spray records and crew bookings persist |
| Repeatable & economical | PARTIAL | source-verified | per-acre labour is posted; no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Hand-pick labour requirement (3 crew, 8 h/ac, 12,000¢/ac) | `src/farmbench/engine/scheduler/capacity.ts:169-175` (`HAND_HARVEST_LABOUR.pumpkin`) | source-verified | PASS |
| Harvest is queued without a booked crew | `src/farmbench/tools/registry-work-order-harvest.ts:581-604` (`HAND_HARVEST_CREW_REQUIRED`) | source-verified | PASS |
| Crew booking charges cash and persists crew terms | `src/farmbench/engine/harvest-logistics.ts:117-205` (`bookCustomCrew`) | source-verified | PASS |
| Per-acre hand labour is charged at completion | `src/farmbench/engine/crop-completion.ts:1591-1611` | source-verified | PASS (entry memo says "Flower cut labour", cosmetic) |
| Wet/frozen seedbed and depth penalties | `src/farmbench/engine/timing-curves.ts:771-782` (`SEEDING_DEPTH`), `soilTemperatureGate` | source-verified | PASS |
| Planter/sprayer calibration outcomes | `src/farmbench/engine/machinery.ts:832` (`checkMachineConfigure`), `machinery-system.ts:1510-1514` | source-verified | PASS |
| PHI/REI violation stamps the lot | `src/farmbench/engine/crop-completion-harvest.ts:648-665`, `application-constraints.ts` | source-verified | PASS |
| Bloom spray beside foraging hives cuts value | `src/farmbench/engine/crop-quality.ts:2036-2042`, `crop-completion-harvest.ts:1091-1100` | source-verified | PASS |
| Rough/careful hand-pick distinction is wired | `src/farmbench/engine/crop-quality.ts:857`, `src/farmbench/engine/harvest.ts:870` | source-verified | **GAP** — no caller passes `handHarvestHandling` |

## Trace

`plant_field` / `spray_field` / `manage_harvest` / `manage_bees` → schemas → handlers in `tools/registry*.ts` → `applyCropWorkOrderCompletion` / `bookCustomCrew` / apiary handlers → stand, soil, spray record, crew booking → scheduler activates only with machine + operator + crew → observation notices → ledger entries for inputs, crew and labour → state invariants.

## Source-verified specifics

- A harvest order without a crew returns `QUEUED` with `handHarvestLabour`, `enablingTool: activate_work_order` and `crewEnablingTool: manage_harvest` (`registry-work-order-harvest.ts:587-604`).
- Crew booking refuses overlapping slots, a ninth crew (`MAX_CUSTOM_CREWS = 8`) and insufficient cash (`harvest-logistics.ts:129-160`).
- Completed pumpkin harvest posts `costCentsPerAcre × field.acres` (divided by the booked-hours factor) as labour expense (`crop-completion.ts:1591-1611`), so hand harvest is not free.

## Gaps

- The `handHarvestHandling: 'careful' | 'rough'` branch is dead: no caller passes it, so rough picking never adds the documented 18% bruise. Harvest bruise still comes from stones/delay (`crop-completion-harvest.ts:1134`). (Low, PK-06.)
