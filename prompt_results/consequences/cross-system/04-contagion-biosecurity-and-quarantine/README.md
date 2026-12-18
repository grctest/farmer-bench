# Consequence audit 04 - contagion, biosecurity and quarantine

## Scope

How infection pressure and vector/material transfer become a herd- or flock-wide event, and how movement control, isolation, treatment, withdrawal, veterinary and food-safety gates, culling and disposal bound it. Caller attestations must not replace persisted disease truth. Apiary/honey, processors and waste are coupling paths, not separate subjects.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` primary; `2` and `3` for repeat reasoning |
| Ruleset | Prompt default `standard`; this repository resolves the sole ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability / detail | `full`; prompt default livestock detail `herd`, while the repository defaults to `individual` (`#resolveLivestockDetail`). Both the herd aggregate path and the cohort/individual path were reasoned from source. |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730-day next-season carryover reasoned from absolute-tick arithmetic |

Runtime was **not re-probed**: no fixed-seed dispatcher probe was authorized, and no tests, lint, typecheck, `lat check`, full check or live provider was run. All statements below are static reasoning or committed artifacts.

## Evidence classes

- **source-verified** - read in `src/farmbench/**` during this audit.
- **committed-artifact** - `lat.md/**`, root `README.md` or `CHANGELOG.md`.
- **historical** - prior `prompt_results/**` reports, leads only.
- **runtime-probed** - none. No probe is authorized, so no runtime claim is made.

## Overall verdict: Partially functional

The biosecurity spine is real and source-verified: one authoritative livestock sale gate enforces clinical sickness, arrival standstill, herd quarantine, bought-in quarantine day, material-vector episodes, ASF/PRRS standstill radius, HPAI control zone, treatment withdrawal, deadstock, movement certificates and broiler maturity in a deliberate order (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`); the Night tick stamps persisted disease (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`); pen SEIR is pen-local (`src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`); evasion fines post once through a ledger once-key (`#postEvasionFine`, `#livestockEvasionFineOnceKey`); processor capacity is a persisted slot ledger (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`); and the shared consumption gate refuses held/unsound lots at donation, neighbour sale, insurance, collateral and feed diversion (`src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`).

It is **not fully functional** because the persisted disease episode does not expire. `advanceHerdForTick` spreads the stale `herd` into `updateLivestock` when `activeDisease` is undefined, so the cleared disease returned by `advanceHerdDisease` is discarded and `HerdState.disease.daysRemaining` sticks (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`). A farm-level material-vector `HealthEpisodeState` similarly has no end writer, so a contaminated-feed exposure blocks the herd forever. Those two defects alone break bounded progression, durable settlement and recoverability; several narrower laundering and observation gaps are listed in `findings-and-fixes.md`.

## Technical-support result: Partially functional

The mechanism exists end to end - trigger, persisted state, Night progression, per-pen spread, sale refusal, priced recovery, ledger settlement and observation - and no crash, double-post or unbounded integer was found in the traced paths. But the bounded-episode contract fails (F-04-04 Critical, F-04-05 High) and the clinical-sickness latch has no lawful release without an unnecessary treatment (F-04-07 High). Gate 3 fails; gates 4, 5, 6, 7, 8 and 9 are partial; gate 10 is not verifiable without a runtime.

## Economic result: Partially functional

Real costs and recoveries are posted: vet fee 8,000c, treatment and vaccine costs, renderer 5,000c / compost 1,500c disposal, 15,000c late-disposal fine, 25,000c evasion fine, 30,000c residue fine, 50% depopulation indemnity. But a permanent quarantine destroys the herd's remaining NAV with no settlement to an end, a contaminated-feed episode can be shed by herd replacement, egg lots produced under withdrawal can be sold after the withdrawal clock expires, and a passing honey lot can clear another colony's residue hold. Losses and recoveries are therefore not correctly bounded or attributed.

## Coverage caveats

- No runtime execution: no seeded run, no 730-day run, no dispatcher probe. Determinism and terminal state at seeds 2/3 and 730 days are reasoned, not observed.
- The natural infection draw is probabilistic; reachability is established from the Night caller and the public `report_disease`/`buy_livestock`/feed paths, not from an observed outbreak.
- Pen-level SEIR, inheritance and next-season carryover are reasoned from source; no `individual`/`cohort` run was executed.
- Processor and apiary paths were sampled at their gate and settlement seams, not exhaustively.
- Prior reports in this folder are historical leads; the current source was re-read for every retained finding.
