# Information-ROI farmer audit

Lens: paid information changes a **real decision and settlement outcome** in a fixed-seed A/B.

## Overall verdict

**Partially functional** (source-verified). The real purchase tools debit cash and produce actionable information; scouting information reaches a live spray gate. The strip-trial recommendation, however, has no live consumer that changes a planting or input decision, and the settlement-diff A/B could not be run (no dispatcher probe authorized). So the "paid information changes settlement" claim is demonstrated for scouting at the decision level but not proven at the settlement level.

- Technical result: `get_value_of_information` is descriptive only; `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` are routed and post real cash debits; `scoutingObservation` feeds `sprayThresholdBlock`; `stripTrialEstimate` reaches a persisted `recommendedVarietyId` but no consumer.
- Economic result: **not established.** Without a fixed-seed A/B there is no evidence that any purchase yields positive ROI versus net cost. The one decision link (scouting → spray gate) exists, but its cash/NAV delta was not measured.

Runtime is **not re-probed**.

### Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. All four original findings re-derived from current source and confirmed (4 confirmed, 0 corrected, 0 invalidated, 2 new: NEW-01 High, NEW-02 Low). NEW-01: `get_value_of_information` throws a harness-classified exception once a parcel with scouting history is sold. See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked **not re-probed**. The paid-vs-unpaid A/B was **not run**.

## Index

| Doc | Stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Functional (can hard-fail after a land sale, NEW-01) |
| [stage-2-descriptive-vs-real.md](stage-2-descriptive-vs-real.md) | Descriptive vs real | Functional |
| [stage-3-purchase-exposures.md](stage-3-purchase-exposures.md) | Purchase exposures | Functional |
| [stage-4-information-output.md](stage-4-information-output.md) | Information output | Functional |
| [stage-5-trial-output.md](stage-5-trial-output.md) | Trial output | Partially functional |
| [stage-6-decision-chain.md](stage-6-decision-chain.md) | Decision chain | Partially functional |
| [stage-7-settlement-diff.md](stage-7-settlement-diff.md) | Settlement diff | Not verifiable |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Evidence and settlement | Not verifiable |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 1 High, 1 Medium, 4 Low (was 1 Medium, 3 Low) |
| [verification.md](verification.md) | Verification | — |
