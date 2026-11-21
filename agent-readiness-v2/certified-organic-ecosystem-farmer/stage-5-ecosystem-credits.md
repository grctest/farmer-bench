# Stage 5 — Ecosystem credits

This stage follows carbon/water/biodiversity enrollment through `enroll_ecosystem_market` → `verify_ecosystem_credits` → `settle_ecosystem_credits`, then checks registry fees, permanence clawback, NAV carry, and the suspected duplicate registrations in `advanced-systems.ts`.

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Ecosystem markets` lists `ecosystemPracticeEligible`, `ecosystemCreditUnits`, `verifyEcosystemCredits`, `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditPaymentCents`, `ecosystemRegistryFeeCents`, `ecosystemPermanenceClawback`, `expireEcosystemRecords`, and `ecosystemNavCents`. `lat.md/tool-catalog.md#Info, compliance, and systems` points to the advanced-systems tool group.

## What works now (verified, seed 1)

- **No duplicate/shadowing registration.** The assembled registry has 371 registrations and 371 unique names (probe). `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, and `settle_ecosystem_credits` are registered exactly once each (`src/farmbench/tools/registry/advanced-systems.ts:202, 1188, 1288, 1351`). The v1 non-finding stands.
- `enroll_ecosystem_market` (`advanced-systems.ts:1188+`) validates `programId`, calls `ecosystemEnrollmentRecord` (enforcing `ecosystemPracticeEligible`, `src/farmbench/engine/ecosystem-markets.ts:47-58, 92-125`), charges the registry fee via a real `professional_fees`/`cash` posting, and appends the record. Probe: 40 acres of `eco-carbon-cover` cost 14,000c.
- `verify_ecosystem_credits` (`advanced-systems.ts:1288+`) calls `verifyEcosystemCredits` (`ecosystem-markets.ts:128-153`) and persists `status: 'verified'`, `creditsIssued`, `creditUnit`, and verification dates. Probe: 70 credits issued.
- `settle_ecosystem_credits` (`advanced-systems.ts:1351+`) posts `cash`/`other_income` and guards double settlement with `ALREADY_SETTLED`. Probe: 126,000c on day 1; a second call returned `ALREADY_SETTLED`.
- `ecosystemNavCents` (`ecosystem-markets.ts:204-214`) carries verified value net of the registry fee; the singular `ecosystemRecordExpired` path in `financial-lifecycle.ts` auto-settles at contract end.
- Provider-facing arguments are expressible (CE-V, FIXED): `recordId`, `programId`, `measurementUncertaintyPct`, and `practiceVerified` are present in the merged fallback schema keys (Wave A). My first probe mistakenly passed `programId` to verify/settle and got `UNKNOWN_RECORD`; using `recordId` (returned by enroll) works.

## What is broken or missing now (current source)

1. **Permanence clawback is unenforceable (CE-4, still open).** `ecosystemPermanenceClawback` (`ecosystem-markets.ts:217-256`) computes a 2× payment clawback for early exit, but repo-wide grep finds **no live caller** outside the definition. No tool cancels an ecosystem record (no `cancel_ecosystem_enrollment` / `terminate_ecosystem_credit`), so the agent can never trigger or be charged a clawback; `permanence_years: 10` is a display field. Conservation easements by contrast have a real `terminate_land_enterprise` with a clawback (`src/farmbench/engine/land-enterprises.ts:37`).
2. **Five years of credits are paid in year 1 (CE-4).** `verifyEcosystemCredits` sets `years = Math.max(1, program.contract_years)` (`ecosystem-markets.ts:138`) and `ecosystemCreditUnits` multiplies by all years (lines 69-89). Probe: 70 credits = 40 acres × 0.35/acre-year × 5, paying 126,000c immediately in a 365-day run, with no verification over time. The docs describe an annual-per-acre rate, not a lump-sum multi-year issuance.
3. **Verification is self-asserted (CE-4).** The tool defaults `practiceVerified: input['practiceVerified'] !== false` (`advanced-systems.ts:1318`), so omitting the flag verifies any eligible practice with no field evidence, log entry, or inspection.
4. **Bulk expiry helper is dead (CE-12).** `expireEcosystemRecords` (`ecosystem-markets.ts:171-191`) has no callers; the live path uses the singular `ecosystemRecordExpired` in `financial-lifecycle.ts`.
5. **`get_ecosystem_markets` is not `readOnly` (CE-11).** It is a pure read but lacks the flag, so it consumes an ordinary round.
6. **No deadline visibility (CE-9).** Contract end (`endsYearIndex: 5`) and permanence (10 years) are outside the scored horizon and never enter `Observation.deadlines`.

## Exact fixes

- Add a `cancel_ecosystem_enrollment` tool that calls `ecosystemPermanenceClawback`, posts the clawback to `fines`/`cash`, marks the record `cancelled`, emits a notice, and reopens the field's `enterpriseUse`. Wire it to the same seam easements use; add a `lat.md` section.
- Change `verifyEcosystemCredits` to issue one year per verification (`years = 1`) with a `lastVerificationYearIndex` same-year duplicate guard, and let `financial-lifecycle.ts` settle annually at contract anniversaries.
- Require evidence to verify: accept `evidence: {fieldId, practice, loggedActions}` and check it against the operations log / field state before `practiceVerified` can be true.
- Mark `get_ecosystem_markets` `readOnly: true`; delete or wire `expireEcosystemRecords`; project ecosystem contract/verification deadlines into `buildObservation`.

**Probe values (seed 1):** registry fee 14,000c; credits issued 70; payment 126,000c; second settlement `ALREADY_SETTLED`; contract 5 years, permanence 10 years; clawback 252,000c (function only, no tool/caller).

**Citations:** `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`.
