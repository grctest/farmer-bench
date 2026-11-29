# Stage 9: Harvest execution and quality grading

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Harvest work order with matched `corn_header_8row` (scope includes `corn_early`) on a calibrated combine. |
| Exported schema | Machine id and concave/fan/ground-speed settings within `COMBINE_SETTING_WINDOWS`. |
| Registration / availability | `checkMachineConfigure`/`headerCoversCrop` gates; work-order binding/queue. |
| Handler / dispatcher | `harvest.ts#harvestToInventory#combineLossFromSettings#applyCombineLoss`; `crackedGrainDockPct`; `headerMismatchOutcome` 18%; `rockIngestionOutcome` 25,000¢ + 2 downtime days. |
| Engine mutation | Integer bushels, inherited 56 lb/bu test weight, ~22% severe-moisture gate, grade/dockage persisted, nutrient export settled; 195 bu/ac ceiling bounds the lot. |
| Scheduler / Night caller | Downtime via `runTick`. |
| Persisted state / invariants | Lot state persists; rejected work rolls back rather than minting a lot. |
| Observation / alert | Rejection codes with enabling tools. |
| Ledger / NAV settlement | Damage/fuel/downtime post once. |
| Exact source symbols | `harvest.ts#harvestToInventory#combineLossFromSettings#applyCombineLoss`; `corn_early.json:60` (195 ceiling). |

## Stage-specific reality

A matched corn header on a calibrated combine with settings inside `COMBINE_SETTING_WINDOWS` is enforced. Loss, cracked-grain dock, header mismatch (18%) and rock ingestion (25,000¢ + 2 days) are wired into completion. The 195 bu/ac ceiling bounds the lot — the hybrid does not inherit full-season corn's higher ceiling — and rejected work rolls back.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Header/combine gates wired | `checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS` | source-verified | full |
| 195 ceiling bounds lot | `corn_early.json:60`; `harvestToInventory` | source-verified | full |
| Rejected work rolls back | completion guards | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Harvest execution and grading are fully wired with the hybrid's own ceiling.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
