# Stage 2 — Enrollment

**Verdict: Works, but two distinct enrollment paths exist.** Ecosystem credit enrollment is practice-gated; `enrollLandEnterprise` is a separate land-enterprise payment seam.

**Design intent.** `lat.md/marketing-channels.md` expects enrollment to mutate state; the prompt asks whether it is gated by practice.

**Source-verified trace (S).**
- `engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (`:134-...`) calls `ecosystemPracticeEligible` (`:89-100`), which requires `program.practice === practice` and `program.eligible_crop_ids.includes(cropId)`; ineligible input throws. Registry fee is charged via `#ecosystemRegistryFeeCents` (`:103`). `#ecosystemEnrollmentRecordForSeason` (`:287-294`) derives a one-year contract so term-end settlement is reachable in 365 days (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`, `:22`).
- Tool entries: `enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1385`) and `enroll_ecosystem_market_season` (`tools/registry/programs.ts:776`) write records into `state.ecosystemMarkets.records`.
- `engine/land-enterprises.ts#enrollLandEnterprise` (`:132-...`) validates field/acres, sweeps expired enrollments and books an annual `cash` debit / program-account credit (`:189-205`). It is a real state mutation but belongs to conservation/land enterprise programs, not ecosystem credit issuance.

**Runtime probe (R).** `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` = `{carbon:0.35, water_quality:12, biodiversity:1, nitrogen:8}`; `ecosystemCreditUnits({kind:'carbon'},100,1)=35`.

**What works / gaps.** Both paths are real and gated. Gap: an agent could call `enrollLandEnterprise` believing it enrolled ecosystem credits and receive an annual payment with no credits issued.

**Fix.** Add an explicit `programKind:'ecosystem'` discriminator and cross-link in the `enroll_ecosystem_market` / `enroll_land_enterprise` tool descriptions so they cannot be confused (Low: `tools/registry/advanced-systems.ts:1385`, `tools/registry/land-enterprises.ts:44`).
