# Stage 3 — Advisory-only separation

**Verdict: Fully functional.** From current source, `pestDailyGrowth` and
`projectResistanceTrajectory` have **no production callers** and are correctly
treated as advisory; `pestDegreeDayPressure`, `pestTreatmentDecision`,
`pestLossBand` and `pestAdvisoryPressure` feed observation/advisory/threshold
paths, and `pestLossBand` additionally prices `pestSettlementEconomics`. No audit
here credits an advisory figure as settled loss or resistance state. The only
caveat is disclosure drift (PP-08 Low), not a mislabelled settlement path.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | All five named helpers exported from `pests.ts`. |
| R | pass | Advisory callers exist and are explicitly labelled (`field-work-advisory.ts:267`, `observe-alerts.ts:4000-4002`). |
| X | pass | Dispatch routes advisory reads to real handlers (source trace; runtime not re-probed). |
| F | pass | No advisory helper is used as a settlement value factor (verified by caller enumeration). |
| O | pass | `advisoryOnly: true`, `basis:'advisory-projection'`, `settlementInput:false` are published. |
| S | pass (separation) | Advisory figures are not persisted as canonical loss/resistance state. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Helper | Production callers (source-verified) | Classification |
|--------|---------------------------------------|----------------|
| `pests.ts#pestDegreeDayPressure` 1007–1025 | `field-work-advisory.ts:232` (forecast), `observe-views.ts:3295`, `observe-alerts.ts:2188` | Observation/advisory only. |
| `pests.ts#pestDailyGrowth` 1164–1210 | **none** (definition only; one comment at `precision-agronomy.md:51`) | Advisory-only helper, no live caller. |
| `pests.ts#pestLossBand` 1234–1286 | `pests.ts:831` (`pestSettlementEconomics`), `pests.ts:1105` (`pestTreatmentDecision`), `observe-views.ts:3299` | Feeds settlement **economics** (stamped at `crop-completion-harvest.ts:1580`) and advisory reads; does **not** drive `settledValueFactor` for diseases (1360). |
| `pests.ts#projectResistanceTrajectory` 1294–1329 | **none** (definition only; docs call it a "hypothetical multi-season calculator") | Advisory-only; not a source of settled resistance. |
| `pests.ts#pestTreatmentDecision` 1065–1121 | `field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts:785` (`pestObservationAlerts`) | Observation/advisory/threshold-alert. |
| `pests.ts#pestAdvisoryPressure` 1027–1046 | `field-work-advisory.ts:165` | Advisory only (new/renamed symbol from the post-remediation notes). |
| `pests.ts#pestSettlementEconomics` 820–847 | `crop-completion-harvest.ts:1392` | Live economics stamp (not applied to disease value factor). |
| `pests.ts#pestSettledValueFactor` 713–726 | `crop-completion-harvest.ts:1363` | Live only for non-disease profiles (see PP-03). |

## Complete trace

- `field-work-advisory.ts#pestEpidemiologyAdvice` returns `advisoryOnly: true`
  (267) and supplies `forecastUnavailableReason` when seed/state/horizon are
  unavailable (276–285). It is reached from `scout_field`
  (`field-work.ts:824-840`) and is the only caller of `pestAdvisoryPressure`.
- `pestObservationAlerts` (`pests.ts:735-800`) uses `pestTreatmentDecision` to
  raise a `spray_field` alert with an economic threshold; it resolves its
  profile with `profileForCropState` (768–778) **without** `includeProvisional`,
  so for potato it names late blight — an honest but entity-misleading alert
  (PP-05).
- `pestLossBand` is the single economics authority for both the advisory
  `pestTreatmentDecision` and the settlement stamp `pestEconomics`
  (`crop-completion-harvest.ts:1389-1398`). Because `pestValueFactor` is forced
  to 1 for disease profiles (1358–1366), that economics is informational, not
  realised loss.
- Resistance: `projectResistanceTrajectory` calls `resistanceFactorAfterSpray`
  only inside its own loop (1320); the live resistance state comes from
  `agronomy.ts#fieldMoaResistance:623+` (see stage 7). No advisory trajectory
  value is written to `FarmState`.
- Caveat PP-08: the persisted scouting `treatment` block (`field-work.ts:932-940`)
  stores `profileId` without the provisional flag that `pestProfileDisclosure`
  supplies on a different seam. That is a disclosure gap, not a claim that an
  advisory helper settles loss.

## Findings

- None at High/Medium. PP-08 (Low) is recorded here for disclosure parity.
- The "all helpers advisory-only" premise from the prior audit is **stale** and
  is listed under "Resolved since prior audit" in
  [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).

Runtime behaviour was not re-probed; no fixed-seed dispatcher probe was run.
