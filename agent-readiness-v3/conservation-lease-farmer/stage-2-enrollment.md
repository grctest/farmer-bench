# Stage 2 - Enrollment

**Question:** can the agent book an annual payment by enterprise and field with published bands and restrictions, settled through the ledger, without double-committing acres?

**Intent:** `lat.md/land-water.md#Reconsidered land enterprises` says `enrollLandEnterprise` "books the payment, records a stewardship or safety notice and takes easement acres out of crop development through `field.enterpriseUse`". `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting; `lat.md/tool-domains.md#Schema fallbacks` requires tool arguments to be expressible by native callers.

## What works now

- `enroll_land_enterprise` (`src/farmbench/tools/registry/land-enterprises.ts:21`) forwards `fieldId`/`field_id`, `kind`, and `acres` to `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:81`). Seed-1 schema-fallback JSON includes `acres`, `kind`, `fieldId`, `field_id`, so the arguments are expressible.
- Seed-1 probe: enrolling F-001 (40 acres) in `conservation_easement` returned `OK` with `annualPaymentCents: 260000` ($2,600), `enrollment.id: LAND-conservation_easement-0-1`, `expiresYearIndex: 1`. Cash moved from 10,000,000c to 10,260,000c (exactly +260,000c). The result data carries both `enrollment` and `amountCents`.
- Settlement is real, not a notice: `postLedgerEntry` credits `gov_payments` (easement) or `other_income` (hunting lease) and debits `cash`, then `finance.cashCents` is reset from `accountBalanceCents(ledger, 'cash')` (`src/farmbench/engine/land-enterprises.ts:81-180`). This satisfies the `lat.md/finance.md#Ledger` double-entry contract.
- Guard behavior verified by probe: a second enrollment on the same field (either kind) returns `PRECONDITION_FAILED`; an unknown kind returns `UNKNOWN_PRODUCT`; an unknown field returns `UNKNOWN_FIELD`; acres above field acreage returns `VALIDATION_ERROR`. The duplicate-field guard lives in the `enrollments.some(...)` check at `src/farmbench/engine/land-enterprises.ts:103`.
- A notice is written on enrollment (`NOTICE-LAND-<id>`, code `Easement Stewardship` / `Hunting Lease Safety`, `src/farmbench/engine/land-enterprises.ts:167-171`), and the enrollment is validated by `assertLandEnterpriseState` through the invariant hub (`src/farmbench/engine/state/invariants-extra.ts:1244`, called at `src/farmbench/engine/state/invariants.ts:106`), including the 12-enrollment cap from `FOUNDATION_BOUNDS.maxLandEnrollments`.

## What is broken or missing now

- **CL-01 (HIGH, also stage 1): the "published bands and restrictions" are not published to the caller.** The handler rejects an invalid `kind` with `UNKNOWN_PRODUCT` but never tells the agent which kinds are valid or what they pay. `LAND_ENTERPRISES` is not returned in `data`, so an agent cannot choose between $65/ac easement and $25/ac hunting lease from the tool surface.
- **CL-07 (LOW): the persona cannot hold both enterprise types on one standard run.** The seed-1 opening has exactly one field (`F-001`, 40 acres). The duplicate-field guard is correct, but it means "hunting leases and conservation easements" requires acquiring a second field - land purchase is outside this audit's guardrails. The second enrollment attempt on F-001 correctly returned `PRECONDITION_FAILED`, confirming the single-field ceiling.
- **CL-08 (LOW, doc drift): `lat.md/enterprise-economics.md#Diversified enterprises` still says "Hunting leases, easements, water-quality trading, exchange brokerage and forestry remain out of scope."** The implemented easement/hunting-lease tree in `src/farmbench/engine/land-enterprises.ts` is not reflected there.

## Exact fixes

- In `src/farmbench/tools/registry/land-enterprises.ts`, include the published band in both the success `data` and the `UNKNOWN_PRODUCT` failure `data`: on failure return `{ kind, validKinds: Object.keys(LAND_ENTERPRISES) }`; on success return `{ ...result.data, band: publishedLandEnterpriseBands()[kind] }` using the helper proposed in stage 1.
- To make the "both enterprises" persona expressible without touching scoring, either publish a second starting field in a scenario library entry (do **not** change the canonical opening, which would break golden hashes) or state the one-field-per-run constraint in the tool description and `get_land_enterprise_status` data.
- Update the stale "remain out of scope" sentence in `lat.md/enterprise-economics.md` to cross-link `[[land-water#Reconsidered land enterprises]]`; no source change is required for this doc-only fix.
