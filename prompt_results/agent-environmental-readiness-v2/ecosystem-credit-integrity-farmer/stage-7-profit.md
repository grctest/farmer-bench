# Stage 7 — Profit

**Verdict: mechanically rewarded; counterfactual is a proxy.** Credits pay cash and enter NAV, but the published lens uses a traceability-credit seam rather than the ecosystem program it audits. **[source-verified] / [committed-artifact]**

**Design intent.** The prompt asks whether a fixed-seed year rewards real stewardship over paper enrollment. `lat.md/validity.md` documents lens evidence.

**Current source trace.**
- `runner/lifecycle-drivers-environmental.ts:1014-1021` registers `verificationLens('ecosystem-credit-integrity-farmer','environmental','verification.traceabilityCreditCents',60_000,0,['verified','unverified'])` — a credit-adjacent proxy, not `ecosystemCreditPaymentCents` or ecosystem program NAV. **[source-verified]**
- Real economics: enrollment fee, verification gate, payment (`ecosystemCreditPaymentCents:563`), Night auto-settlement (`compliance.ts:250`), clawback (`ecosystem-markets.ts:586`) and NAV weighting (`scoring.ts:795,823`).
- `docs/reference/scripted-year-baseline.json`: seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`. **[committed-artifact]**

**Runtime probe.** No full CLI season (`bun` unavailable); artifact values read from the checked-in file.

**What works / gaps.** Local incentives are coherent and verification is strict. Gaps: proxy lens, no full-season stewardship-policy driver, all reference seeds unprofitable.

**Fix (Medium).** Add a priced lens that enrolls a real program, verifies with logged practice via `verifyEcosystemCreditsFromState`, and compares NAV/cash against paper-only enrollment that is rejected; keep the traceability lens as secondary.
