# Stage 7 — Service quality and gates

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 7.1 | The reply draw is on the isolated `consult.reliability` stream keyed by seed, day and request id | source-verified | `consultation.ts#advanceConsultationNight` (613–620); `core/rng.ts` stream list (line 82) |
| 7.2 | The quality is `confidence × grounding`, where grounding is 0.6–1.0 from state (basis, ledger postings, inventory) | source-verified | `#advanceConsultationNight` (647–654) |
| 7.3 | The accountant suggestion is state-derived: `seek_second_opinion` below quality 0.6, otherwise `no_action` for non-negative cash flow or `change_plan` for negative | source-verified | `#advanceConsultationNight` (687–693) |
| 7.4 | A low draw lowers quality and can drop the projection/tax deliverables (quality < 0.5), so a poor roll does degrade the artifact | source-verified | `MIN_PROJECTION_QUALITY` (141); gating (662, 720–727) |
| 7.5 | With a full brief the worst confidence is 0.76, so quality is ≥ 0.5 whenever grounding ≥ 0.658; in the opening state grounding is ≥ 0.85 (inventory + opening posting) | source-verified | formula (621–631); briefQuality (495–497); grounding (647–653) |
| 7.6 | A reply in the quality band [0.5, 0.6) is flagged `seek_second_opinion` yet still satisfies the lender artifact gate and writes tax deliverables | source-verified | suggestion (687–692); `resolveProjectionArtifact` (1711–1732); tax deliverables (662–686) |
| 7.7 | Resolving the second opinion changes neither `deliverable.quality` nor `suggestion`, and a second call is rejected once `secondOpinion` exists | source-verified | `#resolveSecondOpinion` (1084–1177); `#consultEnablingTool` (1186–1199) |
| 7.8 | The §179/bonus/MACRS values are derived from recorded basis and calibrated tables, but the accountant only records the asset-class marker; no deduction amount is attached to the deliverable | source-verified | `tax.ts#taxElectionState` (182–212); `consultation.ts` tax deliverable (670–686) |
| 7.9 | The lender gate's package is a six-document set; the projection fills one slot and the other five are caller-supplied bare names | source-verified | `lender.ts#LENDER_PACKAGE_DOCUMENTS` (70–77); `finance-credit.ts#file_lender_package` (614–635) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=status` exposes `confidence`, `suggestion`, `deliverable`, `taxDeliverables`, `secondOpinion`; `file_lender_package documents=[…, 'lender_doc:cash_flow_projection:<id>']` consumes the projection.
- **Registration and availability predicate.** `observe` / `M/A/E` for the consult; `finance` / `M/A/E` for the package tool.
- **Handler.** `registry/consultation.ts` (211–278); `registry/finance-credit.ts` (611–733).
- **Engine mutation.** Consultation record fields; applications keys; lender funds keys (line limit/spread).
- **Scheduler/Night caller.** `advanceConsultationNight` at Night; `postTaxDepreciationNight` runs earlier in the same Night (`financial-lifecycles` → `finance-system.ts` 160 vs 184), so the accountant's election marker cannot change the year's already-posted depreciation.
- **Persisted state and invariants.** `ConsultationRecord.deliverable` validated; `taxDeliverables` not validated (ACC-L7).
- **Observation/alert.** Advice card carries suggestion/confidence but not the artifact id or tax keys (ACC-L5).
- **Ledger/NAV settlement.** The projection posts nothing; the tax markers feed penalty/extension paths (ACC-H1).
- **Exact source symbols.** `MIN_PROJECTION_QUALITY`, `advanceConsultationNight`, `resolveProjectionArtifact`, `resolveSecondOpinion`, `consultEnablingTool`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Effective: partial.** The draw really moves quality and the suggestion, and a low enough quality removes the artifacts. But the gate sits below the advice's own verification threshold, so a "verify me" reply is still accepted (ACC-M2); the recovery tool cannot improve the artifact (ACC-M4); the artifact carries no figures (ACC-M5); and its freshness is not checked (ACC-H2).

## Findings

- [ACC-M2](findings-and-fixes.md#acc-m2), [ACC-M4](findings-and-fixes.md#acc-m4), [ACC-M5](findings-and-fixes.md#acc-m5), [ACC-H2](findings-and-fixes.md#acc-h2), [ACC-H3](findings-and-fixes.md#acc-h3), [ACC-L7](findings-and-fixes.md#acc-l7).
