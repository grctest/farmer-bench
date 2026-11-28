# Stage 2 — Enrollment

**Verdict: works, but two distinct enrollment paths exist.** Ecosystem credit enrollment is practice-gated; `enrollLandEnterprise` is a separate land-enterprise payment seam. **[source-verified]**

**Design intent.** `lat.md/marketing-channels.md#Ecosystem markets` expects enrollment to mutate state; the prompt asks whether it is gated by practice.

**Current source trace.**
- `ecosystem-markets.ts#ecosystemEnrollmentRecord` calls `ecosystemPracticeEligible` (~89-100), requiring the program's exact practice and eligible crop id; ineligible input is rejected. `#ecosystemRegistryFeeCents` charges the enrollment fee separately. `#ecosystemEnrollmentRecordForSeason` (287-294) derives a one-year contract so settlement is reachable in 365 days (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`).
- Tool entries write records into `state.ecosystemMarkets.records`: `enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1385`) and the season variant (`tools/registry/programs.ts`).
- `land-enterprises.ts#enrollLandEnterprise` (132+) validates field/acres, sweeps expired enrollments and books an annual payment with no credits issued; its tool is `tools/registry/land-enterprises.ts:44`. **[source-verified]**

**Runtime probe.** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` = `{carbon:0.35, water_quality:12, biodiversity:1, nitrogen:8}`; `ecosystemCreditUnits({kind:'carbon'},100,1)=35`. **[runtime-probed]**

**What works / gaps.** Both paths are real and gated. Gap: an agent could call `enrollLandEnterprise` believing it enrolled credits and receive an annual payment with no credits. **[source-verified]**

**Fix (Low).** Add a `programKind` discriminator to both tool descriptions/results so the paths cannot be confused.
