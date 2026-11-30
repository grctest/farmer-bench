# Gate 7 — Recoverable at real cost (honey bees)

Bee feed, treatment, requeen, split, reposition, clean storage and wait-out withdrawal are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_bees action=feed/water/treat/requeen/split/reposition/clean_storage/storage/harvest` and `manageApiaryContracts` are registered with closed schemas. | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | `manageBees` bounds direct-charge chores with `APIARY_CHORE_PHASE_CAP = 8`; `splitGate` refuses a queenless, weak, withdrawal-active or under-syrup colony; `contractBloomSpray` needs real spray evidence. | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`; `src/farmbench/engine/apiary-gates.ts#splitGate`, `#APIARY_CHORE_PHASE_CAP`, `#contractBloomSpray` |
| Handler | `manageBeesTreat` stamps dose/withdrawal, `manageBeesRequeue` stamps recovery, `manageBeesCleanStorage` ventilates taint, `manageBeesReposition` charges a move, `harvestApiaryHoney` settles a lot. | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`, `#manageBeesRequeue`, `#manageBeesCleanStorage`, `#manageBeesReposition`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` |
| Engine mutation | Treatment lowers `miteLevel` by `mite_immediate_efficacy = 0.83`/cumulative 0.92; requeen restores `queenStatus` after `requeening_recovery_days = 25`; `smokeHoneyTaintRisk` and `SMOKE_TAINT_MITIGATION_PCT` reduce taint only after a real clean. | `src/farmbench/catalog/data/apiary/apiary.json`; `src/farmbench/engine/bees.ts#updateColony`; `src/farmbench/engine/apiary-quality.ts#smokeHoneyTaintRisk` |
| Scheduler/Night caller | `createApiarySystem.run` applies the new colony/treatment state on the next tick; withdrawal expiry is tick-based via `honeyWithdrawalUntilTick`. | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Persisted state | Prior mite load, grade, taint and contract history remain after recovery; a requeened colony keeps its `B-<n>` id and `chainAudit`. | `src/farmbench/engine/bees.ts#ApiaryState`, `#ApiaryChainAuditRecordState` |
| Observation/alert | `get_apiary_quality` updates `splitReady`, `miteDynamics.treatmentWindowOpen`, `storedGrade` and `enablingTool` after recovery. | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Recovery action | Feed/treat/requeen/split/reposition/clean-storage are charged once per claim; gains bounded by `deriveSplitReady`, `hiveMoveStress` and the published mite debit/recovery curve in `updateColony`. | `src/farmbench/engine/bees.ts#deriveSplitReady`, `#hiveMoveStress`; `src/farmbench/engine/apiary-gates.ts#splitGate` |
| Buyer/disposal gate | Honey can only be sold after withdrawal expiry; `honeyGrade` still reflects historical taint/moisture, so recovery does not mint premium. | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Ledger/NAV settlement | Feed/dose/move/clean costs post via `postLedgerEntry`; `computeNav` re-derives grade and `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` carryover. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` |

MISSING — no live disposal/replacement sale for a weak or dead colony: `hive_value_cents` is charged only at `manageBeesCore establish`, and NAV carries a grade write-down via `HONEY_GRADE_BOOK_CENTS`, but no `sell_hive`/disposal handler realizes residual hive value. Recorded as finding BE-01.

Verdict: Fully functional (hive-disposal gap recorded as BE-01)
Evidence class: source-verified
