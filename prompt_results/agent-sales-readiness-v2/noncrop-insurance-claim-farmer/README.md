# 68 - The noncrop-insurance-claim farmer

Audit of the non-crop insurance lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turning a damaged bin or structure into a real, bounded indemnity.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: policies round-trip through encode/decode (with a null on malformed input), coinsurance recovers the documented fraction of a loss, the 30-day notice window is computed from the *observed* loss day (a caller date is ignored), the loss is resolved from state (incident/event/asset) and a caller hint can only lower it, and one settlement key per policy/reference/year prevents a duplicate indemnity. No High or Medium defect found; the remaining issues are structural fragility of the string-encoded policy and the immediate-cash claim.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | works |
| 2 Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | works |
| 3 Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | works |
| 4 Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
