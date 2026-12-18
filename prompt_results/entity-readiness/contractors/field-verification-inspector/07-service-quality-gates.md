# Stage 7 — Service quality: effect-data comparisons for all eight kinds

**Verdict: Fail.** Seven of eight kinds have live comparisons against persisted effect data and published bounds; `calibration_check` is dead (VER-H1), and the bin-probe moisture source can grade the wrong lot (VER-M3).

## Evidence matrix (one live comparison path per kind)

| Check kind | Comparison in `evaluateVerificationCheck` | Source | Evidence class |
|---|---|---|---|
| `dig_check` | plant effect present; planter depth presence; down-force 40–150 psi; plate/meter crop token; tender cleanout; skill ≥ 0.5 | `verification.ts:473-517` | source-verified |
| `stand_count` | plant effect; depth + population target; plate/meter token; tender; skill | `verification.ts:314-353` | source-verified |
| `coverage_check` | spray effect; `SPRAYER_BOUNDS` pressure/boom/carrier; nozzle presence | `verification.ts:519-549`; `foundation-seams.ts#SPRAYER_BOUNDS` | source-verified |
| `spray_card` | same sprayer comparisons + calibration overdue | `verification.ts:354-391` | source-verified |
| `loss_check` | harvest effect; `COMBINE_BOUNDS` concave/fan/speed; no-settings finding | `verification.ts:550-576`; `foundation-seams.ts#COMBINE_BOUNDS` | source-verified |
| `bin_probe` | harvest effect; combine bounds; moisture vs 15%; calibration | `verification.ts:422-463` | source-verified |
| `feed_audit` | persisted ration components fed vs expected; skill | `verification.ts:392-421`; `verificationReadingsForOrder:140-158` | source-verified |
| `calibration_check` | only `input.calibrationOverdue === true` adds a finding — never supplied for this kind | `verification.ts:464-472`; `calibrationKindForCheck:46-59`; `scheduler.ts:741-820` | source-verified |
| Ecosystem evidence | state-backed `filedByAgent` rows and required practice actions | `ecosystem-markets.ts#verifyEcosystemCreditsFromState:633-678`, `#ecosystemEvidenceValid:237-263`, `#ecosystemFieldPracticeEligible:279-312` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` `checkKind` (stage 1); `verify_ecosystem_credits` `fieldId`/`loggedActions`/`practice` (`advanced-systems.ts:2204-2215`).
- **Registration/availability:** as stage 1.
- **Handler:** `scheduler.ts:804-824` assembles machine/effect/skill/calibration/readings; `advanced-systems.ts:2258-2266` calls the state-backed verifier.
- **Engine mutation:** bounds constants pinned in `foundation-seams.ts#COMBINE_BOUNDS`/`#SPRAYER_BOUNDS` (state-seams.md:25-27); calibration ages from `machine.calibrationDays` via `calibrationOverdue` (`calibration.ts:293-319`); moisture from persisted inventory lot (`verification.ts:125-139`).
- **Scheduler/Night:** inline completion; no Night re-check.
- **Persistence/invariants:** outcome rows; `assertVerificationState` admits only `VERIFY_CHECK_KINDS` (`invariants-extra.ts:2196-2213`).
- **Observation/alert:** reasons returned in result and notice (stages 2, 5).
- **Ledger/NAV:** downstream corrections (stage 10).
- **Evidence class:** source-verified static; no runtime probe.

## Findings

- VER-H1 (High), VER-M3 (Medium), VER-L2 (Low).
