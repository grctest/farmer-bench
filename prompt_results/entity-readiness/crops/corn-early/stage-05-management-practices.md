# Stage 5: Management practices — best and worst

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Work orders (plant/spray/till/harvest) with machine config. |
| Exported schema | Crop-specific effect data; 33,500 seeds/ac and 53 L/ha planting operations from catalog. |
| Registration / availability | Work-order binding/queue; `checkMachineConfigure`, `headerCoversCrop`. |
| Handler / dispatcher | `crop-interventions.ts`, spray-ticket terms, `beeHazardYieldFactor` 0.88; no-till refuses `till`. |
| Engine mutation | Interventions change persisted crop/soil state; blocked work recoverable. |
| Scheduler / Night caller | `runTick` activates queued orders; calibration affects loss/overlap. |
| Persisted state / invariants | Field history/spray tickets persist. |
| Observation / alert | Specific rejection codes with enabling tools. |
| Ledger / NAV settlement | Consumables charged only on activated work. |
| Exact source symbols | `catalog/data/crops/corn_early.json:33-43`; `timing-curves.ts#MULCH_BONUS_CROPS:1074`; `crop-completion.ts:894`. |

## Stage-specific reality

Prepared seedbed at 33,500 seeds/ac, 0.955 stand fraction, 53 L/ha planting operations, correct depth/downforce, compatible residue management, scouting before spraying and label/PHI/REI compliance are live. Mulch/no-till residue credit includes `corn_early` and reaches soil state; a no-till field refuses `till`; spraying flowering hives applies the 0.88 bee hazard factor.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Interventions persist | `crop-interventions.ts`; `crop-completion.ts` | source-verified | full |
| Mulch credit for hybrid | `timing-curves.ts:1074`; `crop-completion.ts:894` | source-verified | full |
| Blocked work recoverable | work-order binding/queue | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Management practices are wired through work orders with recoverable blocked work.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
