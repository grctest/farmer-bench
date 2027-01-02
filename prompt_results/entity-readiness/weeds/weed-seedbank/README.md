# FarmBench entity audit — weed seedbank

Audit of the single **weed seedbank** entity (0–1 soil seedbank that grows, is controlled and is suppressed by cover) in FarmBench, evaluated against the public-tool agent loop. This directory contains the complete evidence for the audit.

## Overall verdict

**Enforced and verified** (all findings WD-01..WD-08 implemented and covered by committed regression tests; see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md)).

- **Technical support — Complete.** The seedbank is persisted bounded field state (0–1); the live Night dynamics now stop escape growth on cover stands (WD-02) and count a completed full-rate weed-guild herbicide as chemical weed control (WD-03); a zoned spray now debits the field seedbank through the shared `weedSeedbankAfterSpray` helper on both the per-zone spray outcome and the whole-field settlement (WD-01); zone-scoped mechanical `weed` orders apply the reduction exactly once (WD-04); the mechanical rejections publish `enablingTool` (WD-05); the alert and status projections use the same uncontrolled assumption (WD-06); the weed ladder is loaded from the catalog row (WD-07); and the advisory labour hour is labelled as advisory (WD-08).
- **Economics — source-derived, regression-tested.** Mechanical passes charge the published per-acre cost through `weedCompletionCharges` / `weedPassChargeCents` exactly once per order and the per-zone herbicide now reduces the field seedbank on the canonical opening. No fixed-seed 365-day dispatcher run was executed in this pass, so terminal state and entity profitability are not claimed.

### Original audit verdict (kept for history)

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support — Partial.** The seedbank exists as persisted field state (0–1), `advanceWeedSeedbank` has a live Night writer in `agronomy.ts`, `weedToolDecision` / `WEED_TOOL_ECONOMICS` price the mechanical and chemical ladder, mechanical control reduces the persisted field seedbank through a real work order, cross-season state persists, and observations/alerts disclose it. However, on the canonical zoned opening a completed herbicide spray debits **no** persisted seedbank (zone path skips the whole-field 50 % kill and never rolls the field value up), cover crops still grow the seedbank net, and recent chemical control is not counted by the escape gate.
- **Economics — source-derived only; not runtime-probed.** Mechanical passes charge the published per-acre cost through `weedCompletionCharges` / `weedPassChargeCents` exactly once per order; the chemical pass is charged even where it has no seedbank effect. No fixed-seed 365-day run was executed (operator authorization for a public-dispatcher probe was not given), so terminal state, cash trajectory and entity profitability are **not** established.

## Audit configuration (fixed for every claim in this report)

| Item | Value |
| --- | --- |
| Seed | `weed-audit-2026` |
| Ruleset | `realism_v1` (only shipped ruleset) |
| Opening scenario | `standard` with `buildStartingState(catalog)` — field `F-001` (`home_place_40`, 40 ac, 2 opening strip zones, `gridRef`), opening cash 10,000,000 ¢, operating line 5,000,000 ¢, starting fleet without a weed implement |
| Horizon | 365 crop days / 1,460 ticks, four phases per day (morning, afternoon, evening, night) |
| Persona | An AI agent managing `F-001` for one full season through the public tool dispatcher: read state → scout → choose legal ladder tool → pay → verify state → repeat across the year boundary |

## Evidence classes used

| Class | Meaning |
| --- | --- |
| **source-verified** | Read directly from current `src/` in this session (file/symbol cited). |
| **committed-artifact** | A committed test or fixture asserting the behavior (not re-executed in this audit). |
| **runtime-probed** | Observed by executing a fixed-seed dispatcher run. **None** in this report. |
| **historical** | Prior audit text; used only to locate IDs/probes, never to establish current status. |

No `bun test`, full check chain or live model provider was run. Source-derived arithmetic is used only to show impossibility/bounds, never to claim a dispatcher path succeeds.

## Report map

| File | Contents |
| --- | --- |
| [stages.md](stages.md) | One-line stage index and gate verdicts |
| [stage-01-identity-and-state.md](stage-01-identity-and-state.md) | Identity, profile and bounded state exposure |
| [stage-02-dynamics-and-live-callers.md](stage-02-dynamics-and-live-callers.md) | `advanceWeedSeedbank` formula and live caller |
| [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | `projectWeedSeedbank` advisory boundary |
| [stage-04-control-decision-and-economics.md](stage-04-control-decision-and-economics.md) | Ladder decision, work order and published cost |
| [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | Persistence across tick, phase and year; carryover/resistance |
| [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Scouting, status views, thresholds and next enabling tool |
| [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Rejection paths, specificity and recoverability |
| [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) | Profit reconciliation, invariants, second-season repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fix and regression scenarios |
| [verification.md](verification.md) | Method, source anchors, commands and explicit non-claims |

## Findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| [WD-01](findings-and-fixes.md) | High | Zoned chemical spray never debits the persisted field seedbank |
| [WD-02](findings-and-fixes.md) | Medium | Cover-crop stands still earn escape growth (net +0.01/day) |
| [WD-03](findings-and-fixes.md) | Medium | Recent chemical control is not counted by the escape gate |
| [WD-04](findings-and-fixes.md) | Medium | Zone-scoped `weed` orders double-apply the seedbank reduction |
| [WD-05](findings-and-fixes.md) | Low | Mechanical weed rejections omit `enablingTool` |
| [WD-06](findings-and-fixes.md) | Low | Advisory next-season projections disagree between alert and status reads |
| [WD-07](findings-and-fixes.md) | Low | Weed-ladder catalog override seam is unreachable |
| [WD-08](findings-and-fixes.md) | Low | Published weed-tool labour hours are advisory only |

## Scope guardrail

Scope stays on the single `weed seedbank` state and its control decision. Crops, sprayers, weather and cover crops are audited only where a weed action directly depends on them. `projectWeedSeedbank` is a projection that never reaches settlement; it is reported as advisory, not credited as settlement.
