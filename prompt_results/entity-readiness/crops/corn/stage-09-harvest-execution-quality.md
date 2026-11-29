# Stage 9: Harvest execution and quality grading

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Harvest work order with machine config (`corn_header_8row`, `combine_class7/9`). |
| Exported schema | Machine id, concave/fan/ground-speed settings; crop scope includes corn. |
| Registration / availability | `checkMachineConfigure`/`headerCoversCrop` gates; work-order binding/queue. |
| Handler / dispatcher | `harvest.ts#harvestToInventory#combineLossFromSettings#applyCombineLoss`; `crackedGrainDockPct`; `headerMismatchOutcome` 18%; `rockIngestionOutcome` 25,000¢ + 2 downtime days. |
| Engine mutation | Integer bushels at 56 lb/bu; severe-moisture gate near 22%; grade/dockage persisted on the lot; nutrient export settled against soil pool. |
| Scheduler / Night caller | Downtime days advance via `runTick`. |
| Persisted state / invariants | Lot quantity/grade/dockage persist; invariant hub validates; rejected work rolls back. |
| Observation / alert | Rejection codes with enabling tools. |
| Ledger / NAV settlement | Damage/fuel/downtime post once; no lot minted on rejection. |
| Exact source symbols | `harvest.ts#harvestToInventory#combineLossFromSettings#applyCombineLoss`; `COMBINE_SETTING_WINDOWS`. |

## Stage-specific reality

A matched corn header on a calibrated combine with concave 4–20 mm, fan 600–1200 rpm and ground speed ≤8 kph is enforced. Loss, cracked-grain dock, header mismatch (18%) and rock ingestion (25,000¢ + 2 days) are wired into completion. Integer bushels, 56 lb/bu test weight, the ~22% severe-moisture gate, grade/dockage and nutrient export are persisted; rejected work rolls back rather than minting a lot.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Machine/header gates wired | `checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS` | source-verified | full |
| Loss/damage persisted | `combineLossFromSettings`, `applyCombineLoss`, `harvestToInventory` | source-verified | full |
| Rejected work rolls back | work-order completion guards | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Harvest execution and grading are fully wired with rollback on rejection.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
