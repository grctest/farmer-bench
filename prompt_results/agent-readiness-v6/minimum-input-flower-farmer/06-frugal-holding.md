# Stage 6 — Frugal holding (the blocker)

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `manage_storage action=hold_flowers`; `get_storage_status` | Hold implemented (`storage.ts:1223-1331`, dispatch `:1790`) | — | Storage status shows cooler setpoints | — | source-verified | Pass (tool exists) |
| Reachable (cooler) | — | `flowerCoolingGate` requires an existing serviceable bunch structure (`infrastructure-assets.ts:409-455`); only one buildable spec: 2,400 bunches, 400,000¢ (`346-356`) — **no lean size** | Hold refuses `COOLING_REQUIRED` self-hint (`storage.ts:1257-1263`) | Alert only if cooler exists (92-F92-02) | Build posts capital (`structures.ts:343-377`) | source-verified | **Fail: no lean/no-cooler holding entry point** |
| Reachable (harvest) | — | Completion queues without cooler before minting (04) | No lot exists to hold lean | Queue notice | — | source-verified | **Fail** (M93-01) |
| Effective (decay model) | `advanceFlowerQuality` supports `holdingMode:'no_cooler'` 24°C/55% (`flower-quality.ts:141,163-176`) | Night derives mode: linked structure condition ⇒ cooler/no_cooler; unlinked ⇒ infer from stamped temp (`crop-quality.ts:1253-1290`) | No-cooler decay is reachable **only** for (a) lots linked to a *failed* cooler, or (b) zoned lots (no temp stamp). Fresh whole-field lots are stamped with cooler temp at harvest (`crop-completion.ts:1433-1440`) so they decay as "cooler" even unheld | Vase-life/grade in inventory views | Quantity/value keep-factor (`crop-quality.ts:1298-1320`) | source-verified | **Fail: mode exists, entry point does not** (M93-02) |
| Effective (`holdingMode` field) | — | `holdFlowers` writes temp/Rh/structure, **never a `holdingMode`** (`storage.ts:1296-1308`); no such field on storage-quality type (grep: only inputs at `flower-quality.ts:141`, `crop-quality.ts:1259`) | Prompt still-open MI-05 confirmed literally; functionally Night re-derives mode, so cooler decay works — but no-cooler cannot be *selected* | Result `holdingSource:'cooler'` only (`1325`) | — | source-verified | Partial (M93-02) |
| Settled (spoilage) | Graded 7d one-time spoilage (stage 05); raw downgrade to cull at vase 0 / damage ≥75 (`flower-quality.ts:189-201`) | — | Night caller agronomy (`2090-2097`) | — | Losses postings | source-verified | Pass (with cooler) |

## Trace

Three successive gates demand a serviceable cooler: mint (harvest completion), hold (`hold_flowers`), sell_direct. The decay engine already knows how to price a warm shelf; the product surface never lets a whole-field lot reach that state on purpose. The only no-cooler lots in source logic are zoned-path lots (no temp stamp, no gate — 92-F92-04) and lots whose cooler failed after holding — an accident path, not a strategy. For the minimum-input definition ("lean or absent cooler"), the loop is blocked at the first cut.

Findings: M93-01 (Critical), M93-02, M93-03.
