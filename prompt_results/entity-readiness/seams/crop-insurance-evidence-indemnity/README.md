# Crop-insurance evidence → indemnity seam audit

- Prompt: `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`
- Evidence frame (recorded, not executed): seed 1, `standard` ruleset, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized; runtime behavior was **not re-probed**.
- Method: source-first static audit of the current tree. No `bun test`, no check chain, no live model provider, no source/config/test/`lat.md` modification.
- Labels: **source-verified** for every current claim; **historical** only for the prior audit read as a lead. No **runtime-probed** or **committed-artifact** claim is made.

## Overall verdict

**Partially functional.**

- **Technical support:** the policy-authority and evidence-filing legs are fully functional; readiness gating and the once-only day-365 posting are real. The seam is broken at the prevented-planting (PP) ↔ crop-loss boundary: the two paths share no claim identity, so PP acres remain in the day-365 indemnity base and fraud test (F-01), and PP settlement never re-checks policy status or coverage-void filings (F-02). Four Low hardening items are documented (F-03–F-06).
- **Economic result:** not established. No fixed-seed run was executed, and no profitability claim is made for seed 1 or any reference baseline. Source arithmetic proves the F-01 over-payment/denial is possible, but does not prove a run reaches it.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Policy authority | Fully functional | [stage-1-policy-authority.md](stage-1-policy-authority.md) |
| 2 | Evidence | Fully functional | [stage-2-evidence.md](stage-2-evidence.md) |
| 3 | Readiness | Partial | [stage-3-readiness.md](stage-3-readiness.md) |
| 4 | Payment | Partial | [stage-4-payment.md](stage-4-payment.md) |
| 5 | Dedupe | Partial | [stage-5-dedupe.md](stage-5-dedupe.md) |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) · Method and limits: [verification.md](verification.md)

## Resolved since prior audit

The post-remediation items called out by the prompt (CIE-01/02/03 and the day-365 stamp) were re-verified in current source and are **not** re-reported as open. See the "Resolved since prior audit" subsection of `findings-and-fixes.md` and the verification record. The remaining caveats F1/F2 were re-verified and are still open (reported here as F-01/F-02).

## Scope

Only this seam and the policies it serves: `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `close_program_documents`/`file_acreage_report` as evidence writers, `get_insurance_status`, the insurance Night wrappers and the PP sweep. Non-crop insurance, disaster aid and program stacking are touched only where this seam's recovery/dedupe depends on them.
