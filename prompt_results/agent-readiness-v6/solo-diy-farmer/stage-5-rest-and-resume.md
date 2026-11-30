# Rest and resume — solo DIY farmer

**Verdict: Fully functional for technical rest/resume — economics unproven (SOLO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `advance_one_day`, `rest_until_fit`, Night settlement, `activate_work_order` | registries live | source-verified |
| Carry-over | `autoResumeDecision:502`, `applyResumeCancel` | live | source-verified |
| Stale pause | `scheduler/index.ts:1900-1929` suppresses cancel when owner unavailable | SOLO-04 resolved | source-verified |
| Operator pause | owner-paused orders do not auto-resume | live | source-verified |
| Horizon | sleep clamp, terminal state | live | source-verified |

## Trace

Orders survive rest days when conditions permit, operator pauses do not auto-resume, and stale orders cancel with honest sunk costs; unavailable-owner pauses survive (SOLO-04 resolved). No profitability claim (SOLO-01).

## How to fix

Add no-hire seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SOLO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
