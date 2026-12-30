# Combine setup, header scope and harvest losses.

## Scope

Verify a harvest order requires a header whose crop scope covers the standing crop and a combine configured within concave, fan and ground-speed windows. Check that `headerCoversCrop` and the combine setting windows are consumed at execution, that a mismatched header or out-of-window setting raises real harvest loss persisted on the lot, and that the operator's skill or fatigue modulates those losses rather than the settings being cosmetic.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `harvest.ts#combineLossFromSettings`, `headerMismatchOutcome`, `HEADER_MISMATCH_LOSS_PCT` (18), `machinery.ts#headerCoversCrop` | source-verified | Pass |
| Reachable | `registry-work-order-activation.ts` checks `headerCoversCrop` before binding; `parseHarvestSettingFields` accepts validated settings | source-verified | Pass |
| Executed | `machinery-system.ts` Night pass calls `combineRotorLossPct` / `crackedGrainDockPct`; `crop-completion-harvest.ts` calls `combineLossFromSettings` | source-verified | Pass |
| Effective | out-of-window settings reduce lot quantity/value and set `combineLossApplied`; mismatched header adds loss/dockage | source-verified | Pass |
| Observable | `COMBINE_SETTINGS_LOSS` / `COMBINE_UNCALIBRATED` notices, `COMBINE_ROTOR_LOSS_BASE_PCT` | source-verified | Pass |
| Settled | loss persists on the lot once (`hasCombineLossApplied` single-writer) | source-verified | Pass |

## Trace

- Header crop scope: a harvest order requires a header whose `crop_scope` covers
  the standing crop; mismatch is refused at activation unless explicitly
  acknowledged (then `headerMismatchOutcome` charges 18% field loss + 5%
  dockage).
- Combine settings: `combineRotorLossPct` penalises concave outside 3–20 mm,
  fan outside window, ground speed / rotor loss; `crackedGrainDockPct` charges
  dockage for tight concave or fast rotor.
- Settings are consumed twice: the Night `machinery-system.ts` pass applies loss
  to the harvested lot, and `crop-completion-harvest.ts` prices `combineLossFromSettings`
  into yield; `hasCombineLossApplied` guarantees single application.
- **Gap (F-01):** operator skill/fatigue do not modulate combine loss; only
  `workerSkillFactor` at harvest settlement and combine settings/calibration do.

## Outcome

**Functional (source-verified).** Header scope, setting windows and persisted
harvest loss are live and consequential; skill modulation of loss is absent
(F-01).

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: functional
