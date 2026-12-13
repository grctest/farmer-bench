# Verification

## Method

Source-only. No app, dispatcher probe, test, lint, typecheck, `lat check`, full
check chain or live provider was run (batch RULES). Runtime is **not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Four implement ids exist in the catalog | Pass | `equipment.json` |
| V2 | Any of them is in the opening fleet | **Fail** | `equipment.json#starting_fleet` |
| V3 | Forage cutter crop scope is enforced at binding | Pass | `machineCapabilityVerdict` |
| V4 | Cut creates a curing windrow and reduces standing forage | Pass | [[src/farmbench/engine/forage.ts#advanceForageNight]] (`beginForageCut`) |
| V5 | Rain during curing lowers quality | Pass | `advanceCuring` |
| V6 | Baling refuses severe moisture | Pass | [[src/farmbench/engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT]] |
| V7 | Wet bale carries a combustion risk | Pass | `combustionRiskPct` |
| V8 | Night combustion removes kg and posts a loss | Pass | [[src/farmbench/engine/forage.ts#advanceForageNight]] |
| V9 | Storage capacity refuses a full bin with an alternative | Pass | `baleForage` |
| V10 | Wet bale is blocked at sale | Pass | `sell_forage` |
| V11 | Lab test costs cash and revalues the lot after turnaround | Pass | [[src/farmbench/engine/forage.ts#testForageLot]] |
| V12 | Feed-cover shortfall is detected and covered | Pass | `forageBudgetClosure` |
| V13 | Emergency feed respects available cash | **Fail** | no cash check |
| V14 | Baler calibration is read from the baler | **Fail** | reads `order.machineId` (tractor) |
| V15 | Bale quality uses the baler's condition | **Fail** | uses power-unit condition |
| V16 | Mulcher calibration loss is applied | **Fail** | no caller |
| V17 | Implement cleaning is reachable | **Fail** | tool unregistered |
| V18 | Machine spill is reachable | **Fail** | no caller |
| V19 | Combustion cleanup is reachable | **Fail** | `cleanStorageStructure` no caller |
| V20 | Bale block requeues and reverses costs once | Pass | scheduler bale-block path |

## Replay / year-boundary assertions (source-derived, not executed)

- Forage lot ids are canonical and sequenced; a replay cannot mint a second lot.
- The Night pass is a pure state function; replay reproduces.
- Emergency feed is once per crop year by notice id.
- Wet clocks, quality, combustion risk, tests and cover state have no year-rollover reset found.
- Calibration ordinals are absolute.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded rain, combustion, rot and breakdown draws.
- Buyer/feed behavior for moldy or wet forage.
- Agent observability of the alerts.
