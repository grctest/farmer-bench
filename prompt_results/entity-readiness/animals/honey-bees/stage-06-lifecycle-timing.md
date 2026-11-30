# Stage 6 — Lifecycle and seasonal timing (honey bees, rerun3)

Verified current: nectar days 60–240, treatment day 42, 14-day withdrawal, 25-day requeen recovery, 25–35% winter loss; `deriveSplitReady` and the new `apiary-gates.ts#splitGate` gate splits on persisted population/health/season. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Season windows | `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR/#CALIBRATED_APIARY` | source-verified | pass |
| Split readiness | `bees.ts#deriveSplitReady`, `apiary-gates.ts#splitGate` | source-verified | pass |
| Winter risk | `bees.ts#deriveWinterRisk` | source-verified | pass |
| Horizon fits cycle | 365-day horizon contains establish→treat→harvest→winter→split | source-verified arithmetic | pass |

## Full trace

- **Tool/action:** `manage_bees action:establish/split/treat/feed`.
- **Handler:** `splitGate` checks queenright, population ≥10000, health ≥50%, no withdrawal, syrup ≥5 kg, recovery window, season end.
- **Night:** seasonal colony advancement; winter risk published.

## Findings / now-fixed

- No current finding at this stage. `splitGate` is a newly verified single split-timing authority.

## Renewal (current source, 2026-11-30)

**Stage 6 — Lifecycle and seasonal timing (honey bees, rerun3)** is **fully functional** against current source. Live symbols for this path include `bees.ts`, `apiary-quality.ts#driftExposureForPlacement/#extractionLabour/#honeyGrade`, `apiary-gates.ts#splitGate`, `certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `manage_bees`, `assertApiaryContracts`, `buildObservation`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
