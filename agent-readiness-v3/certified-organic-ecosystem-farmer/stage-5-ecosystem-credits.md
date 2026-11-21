# Stage 5 — Ecosystem credits

Intended behavior: an agent enrolls eligible land/practices, pays a registry fee, verifies credits with field/practice evidence, settles verified credits to cash, carries value in NAV, and faces a permanence clawback on early exit. Documented in `lat.md/marketing-channels.md#Ecosystem markets`.

## What works now

Most of this loop is live and settles real cash (v2 CE-4 clawback half is FIXED):

- `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1236`) gates on `ecosystemPracticeEligible` (`src/farmbench/engine/ecosystem-markets.ts:56`) and charges `ecosystemRegistryFeeCents` (`:70`) to `professional_fees`/`cash`. Seed-1 probe: 20 acres of `eco-carbon-cover` cost a 7,000c fee and produced record `ECO-0-2-1` with `permanenceYears: 10`, `endsYearIndex: 5`.
- `verify_ecosystem_credits` (`:1336`) calls `verifyEcosystemCredits` (`:151`). When evidence is supplied, `ecosystemEvidenceValid` (`:137`) rejects a mismatch; `practiceVerified: false` rejects the claim (`REJECTED`).
- `settle_ecosystem_credits` (`:1416`) pays `ecosystemCreditPaymentCents` (`:302`) into `other_income`/`cash` with an `ALREADY_SETTLED` guard (`:1436`). Seed-1 probe paid **63,000c** for 35 credits.
- `get_ecosystem_markets` (`:175`) computes `navCents` via `ecosystemNavCents` (`:313`), net of registry fee.
- Clawback is now genuinely wired: `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts:662`) calls `cancelEcosystemEnrollmentRecord` (`ecosystem-markets.ts:213`) -> `ecosystemPermanenceClawback` (`:325`), posts the clawback to `fines`/`cash`, marks the record `cancelled`, and zeroes `creditsIssued`. Seed-1 probe after settlement: cancel -> `clawbackCents: 126000`, `reason: 'permanence_breach'`, `status: 'cancelled'`, `creditsIssued: 0`.
- Bulk expiry is wired too: `expireEcosystemRecordsForState` (`:273`) is called from `src/farmbench/engine/compliance.ts#sweepComplianceFilings:229`, emitting `ECOSYSTEM_RECORD_EXPIRED` notices. This closes the v1/v2 "expireEcosystemRecords is dead" half of CE-12.
- `get_ecosystem_markets` is `readOnly: true` (`:179`) — CE-11 fixed.

## What is broken or missing now

CE-4 (PARTIAL) — two semantic gaps remain:

1. **Five years of credits paid in year 1.** `verifyEcosystemCredits` uses `years = Math.max(1, program.contract_years)` (`:165`) and passes it to `ecosystemCreditUnits` (`:78`). The 5-year `eco-carbon-cover` program therefore issued `20 acres × 5 years × 0.35 = 35` credits on day 2, settled for 63,000c. `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:8`) is explicitly "per acre year", so a single verification should issue one year's worth.
2. **`verifyEcosystemCreditsForYear` is dead.** The correct one-year, evidence-mandatory path exists at `:186` (evidence required at `:189`; same-year duplicate guard at `:192`; one-year issuance at `:203`), but a repository-wide search finds no caller. The live tool still calls the looser `verifyEcosystemCredits`.
3. **Evidence remains optional.** The tool only builds `evidence` when both `fieldId` and a non-empty `loggedActions` array are supplied (`advanced-systems.ts:1370-1386`); `practiceVerified` defaults to `!== false` (`:1369`). Seed-1 probe verified with **no** evidence and still received the full 35 credits. Mismatched evidence is rejected, but omission is rewarded.
4. NEW-16 (Low): the markets read shows `navCents` but no pending clawback, so an agent cannot price permanence exposure before cancelling.

## Exact fixes

1. In `src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool` (`:1364`), call `verifyEcosystemCreditsForYear` (`src/farmbench/engine/ecosystem-markets.ts:186`) instead of `verifyEcosystemCredits`. This enforces mandatory evidence, the one-credit-year issuance, and the same-year duplicate guard.
2. Change `verifyEcosystemCredits` (`ecosystem-markets.ts:151-180`) to default to `years = 1`, or delete it and export the one-year path as the canonical helper, so no caller can mint a multi-year windfall.
3. If evidence is intentionally optional for some programs, require it at the tool boundary for any program whose `permanence_years > 0`, returning a dedicated `EVIDENCE_REQUIRED` code rather than silently verifying.
4. Add `pendingClawbackCents` to `get_ecosystem_markets` result (`:175-205`), computed from `ecosystemPermanenceClawback` with the current `yearsHeld`, so the agent can see the cost of an early exit.
