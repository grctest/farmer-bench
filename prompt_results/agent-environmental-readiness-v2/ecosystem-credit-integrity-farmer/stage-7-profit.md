# Stage 7 — Profit

**Verdict: Mechanically rewarded; counterfactual is a proxy.** Credits pay cash and enter NAV, but the published lens uses a traceability-credit seam rather than the ecosystem program it audits.

**Design intent.** The prompt asks whether a fixed-seed year rewards real stewardship over paper enrollment. `lat.md/validity.md` documents lens evidence.

**Source-verified trace (S).**
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:1014-1021` registers `verificationLens('ecosystem-credit-integrity-farmer','environmental','verification.traceabilityCreditCents',60_000,0,['verified','unverified'])`. The seam is a traceability credit, not `ecosystemCreditPaymentCents`, so the lens prices a credit-adjacent proxy.
- Real economics: enrollment fee (`ecosystemRegistryFeeCents`, `:103`), verification gate (`:247-284`), payment (`ecosystemCreditPaymentCents`, `:563`), Night auto-settlement (`compliance.ts:250`), clawback (`ecosystem-markets.ts:586`) and NAV weighting (`scoring.ts:795,823`).
- Reference: `docs/reference/scripted-year-baseline.json` seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`.

**Runtime probe (R).** No full CLI season (no `bun`); artifact values read from the committed file.

**What works / gaps.** Local incentives are coherent and verification is strict. Gaps: proxy lens, no full-season stewardship-policy driver, all reference seeds unprofitable.

**Fix.** Add a priced lens that enrolls a real ecosystem program, verifies with logged practice, and compares NAV/cash against a paper-only enrollment that is rejected; keep the traceability lens as secondary (Medium: `runner/lifecycle-drivers-environmental.ts:1014`, reusing `verifyEcosystemCreditsFromState`).
