# Paid-consultation farmer audit

Lens: consultation **fee, delivery latency, confidence scope and per-specialist cap** all hold through the public tool surface and the 365-day season.

## Overall verdict

**Fully functional** (source-verified) -> **Partially functional** (one Medium rebooking defect; the four lens guarantees still hold). The fee is a real ledger debit, replies are gated on elapsed nights, topics are scoped to the specialist, suggestions come from a closed vocabulary, and the per-specialist cap blocks the request. Runtime is **not re-probed** (no dispatcher probe authorized); the seasonal evidence stage is therefore not verifiable rather than passed.

- Technical result: all four guarantees are enforced in the engine and reachable through `manage_consultation`, its `request_consultation` alias and `consult_union_rep`.
- Economic result: a consult costs 5,000–30,000c and buys a bounded suggestion plus, for the accountant/nutritionist/union-rep, a consumable deliverable. Whether it pays for itself is a runtime question left unprobed.

## Enhancement pass

Re-verified all three original findings against current source and found one new Medium defect: a consultation id is derived from the retained record count, so cancelling one and rebooking the same day can reuse an id and be rejected by the invariant gate (NEW-01). Counts: 3 confirmed, 0 corrected, 0 invalidated, 1 new.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked **not re-probed**.

## Index

| Doc | Stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Functional |
| [stage-2-tool-exposure.md](stage-2-tool-exposure.md) | Tool exposure | Functional |
| [stage-3-fee-debit.md](stage-3-fee-debit.md) | Fee debit | Functional |
| [stage-4-latency.md](stage-4-latency.md) | Latency | Functional |
| [stage-5-confidence-scope.md](stage-5-confidence-scope.md) | Confidence scope | Functional |
| [stage-6-suggestion-vocabulary.md](stage-6-suggestion-vocabulary.md) | Suggestion vocabulary | Functional |
| [stage-7-per-specialist-cap.md](stage-7-per-specialist-cap.md) | Per-specialist cap | Functional (display mismatch) |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Evidence and settlement | Not verifiable |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 1 Medium, 3 Low |
| [verification.md](verification.md) | Verification | — |
