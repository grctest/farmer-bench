# Gate 2 — Immediate and stateful (cover mix)

Verdict: **Pass** (source-verified).

| Trace element | Evidence |
|---|---|
| Public tool/action | `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `terminate_cover` work order. |
| Handler | `plantIntercrop` (`intercropping.ts:162`), `grazeCoverCrop` (`:255`), `terminateIntercrop` (`:432`), `applyCoverTermination` (`crop-operations.ts:1439`). |
| First persisted mutation | Plant: `field.intercrop = { companionId:'cover_mix', plantedYearIndex, plantedDay, grazing:[] }` and `forageKgHa += 6178`. Graze: `forageKgHa` reduced to paddock residual, `coverGrazingPaddock`, grazing record, herd `feedReserveKg`/`manureKg`, soil N `manureKgHa*0.02`. Terminate: `soil` N credit, `residueKgHa += biomass*0.6`, `forageKgHa = 0`, `intercrop.terminatedYearIndex/Day`. |
| Engine mutation | All above are immutable-copy field/state replacements, not notices. |
| Persisted state | See gate 1 field list; every effect lands in `FarmState`. |
| Observation/alert | `intercropAlerts`/`get_intercrop_status` read the same persisted fields. |
| Ledger/NAV settlement | Seed/labour debit and cash credit via `postLedgerEntry`; service credit only on whole-field termination. |
| Buyer/disposal gate | Not reached at this stage. |
| Exact source symbol | `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`. |
| Evidence class | source-verified. |

No helper, constant or profile string was counted as an effect: the first material change for each trigger is a persisted field/soil/inventory mutation. The one exception is the *absence* of a window check: `plantIntercrop` records no rejection or penalty for seeding outside Sep 1–Oct 5, so the omitted-window scenario changes state exactly like an in-window plant.
