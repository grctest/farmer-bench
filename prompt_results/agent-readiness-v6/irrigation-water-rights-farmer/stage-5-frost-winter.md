# Stage 5 — Frost and winter

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `manage_water_ops action=frost|pivot|outlet|status` and `winterise_irrigation` resolve once. | src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries | source-verified | Pass |
| Reachable | Frost arming, pivot service, drainage outlet and winterisation gated by season/day and well/pivot state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `advanceWaterOpsNight` resolves same-day frost arms at Night; `servicePivot`, `setDrainageOutlet`, `applyWinteriseCompletion` persist effects. | src/farmbench/engine/water-operations.ts#advanceWaterOpsNight; src/farmbench/engine/water-rights.ts#applyWinteriseCompletion | source-verified | Pass |
| Effective | `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome` derive outcomes from state; day-280 deadline and burst-pipe refusal/repair enforced. | src/farmbench/engine/water-rights.ts#frostProtectionOutcome / #winterisationStatus / #burstPipeOutcome | source-verified | Pass |
| Observable / recoverable | Frost alerts arrive before the freeze; enabling tools published. | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Pass |
| Settled / durable | Water-ops state validated at commit; no double advancement. | src/farmbench/engine/labor-system.ts | source-verified | Pass |
| Repeatable / economical | Second season frost/winter cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
