# Stage 6 — Wear, service and breakdown

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | structure status; `repair_structure`; due-day notices | source-verified |
| Handler / Night | `infrastructure-assets.ts#applyStructureWeatherDamage:751`; `market-system.ts:388` | source-verified |
| Engine mutation | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:691`, `#failedStorageSpoilageFactor:700` (.25 step for failed bin/silo) | source-verified |
| Observation | `scenario.ts:141-147` due 160/210; `observe-alerts.ts` deadlines; `observe.ts:2377` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition decays from weather/use | `infrastructure-assets.ts:822`; `events.ts:623` | source-verified | Effective | PASS |
| Failed inspection flips to failed state | `infrastructure-assets.ts` infrastructure failure path | source-verified | Executed | PASS |
| Failed bin/silo raises spoilage on all lots | `infrastructure-assets.ts:700-718`; `market-system.ts:388` | source-verified | Effective | PASS |
| Due days observable with enabling tool | `observe-alerts.ts`; `observe.ts:2377` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
