# Stage 5: Management practices — best and worst

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Work-order tools (plant/spray/till/harvest), `checkMachineConfigure`, `spray_field`. |
| Exported schema | Crop-specific effect data required; work orders bind machine/operator. |
| Registration / availability | `maybeActivateCropWorkOrder` binds or queues; `isBoundWorkOrder` gates seed consumption. |
| Handler / dispatcher | `crop-interventions.ts`, `agronomy-spray-efficacy.ts`, spray-ticket terms (label/PHI/REI), `beeHazardYieldFactor` 0.88. |
| Engine mutation | Interventions change persisted crop/soil state; blocked work stays recoverable rather than paid and forgotten. |
| Scheduler / Night caller | `runTick` activates queued orders; machine calibration affects loss/overlap. |
| Persisted state / invariants | Field history, spray tickets, machine config persist. |
| Observation / alert | Specific rejection codes with enabling tools. |
| Ledger / NAV settlement | Consumables charged only on activated work. |
| Exact source symbols | `checkMachineConfigure`, `headerCoversCrop`, `spray_field`; `timing-curves.ts#MULCH_BONUS_CROPS:1066-1075`; `crop-completion.ts:894`. |

## Stage-specific reality

Prepared seedbed at 33,500 seeds/ac with 0.955 stand fraction, correct depth/downforce, residue managed by compatible tillage/no-till, scouting before spraying and label/PHI/REI compliance are all live. `MULCH_BONUS_CROPS` includes corn and reaches soil state; a no-till field refuses a `till` order rather than silently accepting it. Spraying a flowering crop beside hives applies `beeHazardYieldFactor` 0.88.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Interventions change persisted state | `crop-interventions.ts`; `crop-completion.ts` | source-verified | full |
| Mulch/no-till credit live | `timing-curves.ts:1066-1075`; `crop-completion.ts:894` | source-verified | full |
| Blocked work recoverable | work-order activation binding/queue | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Management practices are wired through work orders with recoverable blocked work.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
