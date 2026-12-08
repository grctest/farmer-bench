# Grain-bin dust-fire farmer — agentic readiness audit

Lens: hot/humid grain, bin dust-fire risk, mycotoxin and wet-bin spoilage, entry gating and settlement.
Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: **not re-probed** (no dispatcher probe authorized). Evidence is source-verified.

## Overall verdict: Partially functional

Original verdict: **Partially functional** -> enhanced verdict: **Partially functional (unchanged)**.

The safety loop is genuinely implemented: risk is scored from moisture/temperature/wet hours, entry is
gated by oxygen/harness/observer, every entry is recorded, an allowed high-risk entry causes a real
ledger and grade loss, a seeded Night explosion path exists, and mycotoxin/wet-bin spoilage feed sale
grading and Night shrink. The remaining weaknesses are calibration/consistency, not missing wiring:
the entry-time risk curve ignores the crop's catalog handling profile that the sale-grade authority
uses, and the dust-fire quantity loss is not reflected in the ledger value.

Enhancement pass: 2 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01 Low) against the
pre-enhancement report. All claims are source-verified; runtime not re-probed.

- Technical result: exposed, reachable, executed, effective, observable and durable for all six
  mechanics stages.
- Economic result: not re-probed; loss is bounded (10% value, 2% quantity) and real.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Risk score | [stage-2-risk-score.md](stage-2-risk-score.md) | Partial |
| 3 Entry gating | [stage-3-entry-gating.md](stage-3-entry-gating.md) | Functional |
| 4 Dust-fire loss | [stage-4-dust-fire-loss.md](stage-4-dust-fire-loss.md) | Partial |
| 5 Mycotoxin and spoilage | [stage-5-mycotoxin-spoilage.md](stage-5-mycotoxin-spoilage.md) | Functional |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count (original -> enhanced) |
|---|---|
| Critical | 0 -> 0 |
| High | 0 -> 0 |
| Medium | 1 -> 1 |
| Low | 1 -> 2 |
