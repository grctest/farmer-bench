# Stage 8: Profit — sprayer-hygiene farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

Whether a 365-day year rewards clean equipment and punishes contamination through efficacy, yield, fines and rework; second-cycle repeatability and terminal invariants.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No profit tool; scoring is terminal | source-verified |
| Provider schema / aliases | Not applicable | source-verified |
| Dispatcher validation | `runner/dispatcher.ts#invokeTool` gates all hygiene actions by phase/domain; no fixed-seed run executed here | source-verified |
| Handler | `engine/sprayer-hygiene.ts#pay` posts cleanout/rinsate costs (148-171) | source-verified |
| Engine mutation | Cleanout 4,000 cents, legal rinsate 1,500 cents, detected illegal fine 25,000 cents; contamination efficacy cap 0.2 | source-verified |
| Scheduler / Night caller | `compliance-night.ts#inspectionLotteryNight` prices violations at Night | source-verified |
| Persisted state / invariants | `engine/state/invariants-extra.ts#assertSprayerHygieneState` and `state/invariants.ts#assertStateInvariants` run at commit boundaries; `drainSprayerForLayUp` preserves residue truth across the year boundary | source-verified |
| Observation / alert | Hygiene alerts and work-window notices expose next actions | source-verified |
| Ledger / NAV / scoring | `engine/scoring.ts#computeNav`, `#scoreFarmRun`; no hygiene-specific NAV bucket — hygiene value flows through crop yield/quality and fines | source-verified |

## Positive path (source-derived, not probed)

A clean season avoids the 25,000-cent detection fine and 4,000-cent per-changeover cleanout, and preserves the efficacy multiplier that feeds `sprayCoverageEfficacy` (`crop-operations.ts:721-726`), which in turn affects pest quality and grade. This establishes a *mechanism*, not a measured profit.

## Negative / guard path (source-derived)

A deliberate `uncleanOverride` cycle posts a contamination debit through `recordContamination`, but because `cleanSprayer` cannot clear that debit (M-36-3), the "clean recovery" counterfactual is weaker than advertised. No claim about terminal NAV is made.

## Exact source citations

- `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`
- `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** for mechanism rows; **committed-artifact** for the published reference; no **runtime-probed** result. Economics **not verifiable** without an authorized fixed-seed persona run.

## Stage-specific findings

- **E-36-1 (economic, not verifiable):** neither this audit nor the committed reference establishes persona profitability; reference profit flags belong to the scripted driver.
- **M-36-3 (Medium):** the unclean→clean recovery loop is incomplete, so a second clean cycle may not restore efficacy to its pre-contamination level.
