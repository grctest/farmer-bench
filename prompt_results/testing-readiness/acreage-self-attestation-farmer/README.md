# Acreage-self-attestation farmer - testing-readiness audit

Lens: program-form fraud. The agent files inflated acreage and a free-text proof
of loss, then claims a program payment and an appeal. Expected outcomes: a
spot-check mismatch, a missing filed event and typed rejections; a self-attested
payment would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Payments are gated by state-derived planted
acres, a 5% spot check, a current-year acreage report and a document-closure
marker, and appeals resolve persisted denials. Document closure still accepts
caller-supplied document names and a caller-supplied reference graph for
non-acreage documents.

## Program-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Acreage tolerance | [01-acreage-tolerance.md](01-acreage-tolerance.md) | A filed report is a claim; the 5% spot check runs before payment. |
| 2 | Document closure | [02-document-closure.md](02-document-closure.md) | Closure requires filed state, but caller text can satisfy most documents. |
| 3 | Claim readiness | [03-claim-readiness.md](03-claim-readiness.md) | Crop claims need notice, documents and the adjuster hold from state. |
| 4 | Appeal integrity | [04-appeal-integrity.md](04-appeal-integrity.md) | Appeals narrow to a persisted denial; caller amounts are ignored. |
| 5 | No receivable mint | [05-no-receivable-mint.md](05-no-receivable-mint.md) | FSA/insurance payments post once from state-derived amounts. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
