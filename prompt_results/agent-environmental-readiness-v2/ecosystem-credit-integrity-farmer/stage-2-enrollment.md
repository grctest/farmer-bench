# Stage 2 — Enrollment (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/marketing-channels.md#Ecosystem markets` and `lat.md/land-water.md` require enrollment to bind to real acres/field and commit to a practice; `enrollLandEnterprise` is the land-enterprise seam named in the prompt.

## Exposed / reachable / functional

- **Ecosystem credit enrollment:** `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1273-1395`) resolves the program from the catalog, requires `fieldId`, computes `ecosystemFieldPracticeEligible` (`:1298-1303`), calls `ecosystemEnrollmentRecord` (`:1320-1338`), charges the registry fee to `professional_fees`/`cash` (`:1354-1373`) and persists an `enrolled` record (`:1374-1394`). Eligibility requires `program.practice === practice`, eligible crop, existing field, `acres <= field.acres`, and agent-filed operations (`ecosystem-markets.ts:84-96,206-240`).
- `enroll_ecosystem_market_season` (`tools/registry/programs.ts:683`) uses `ecosystemEnrollmentRecordForSeason` (1-year contract, `ecosystem-markets.ts:18,282-290`) so term-end settlement is reachable within 365 days.
- **Land enterprises:** `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise:115`) is wired through `enroll_land_enterprise` (`tools/registry/land-enterprises.ts:17-47`) and mutates cash, field `enterpriseUse` and the enrollment record with real annual payments and breach clawbacks (CHANGELOG Unreleased).

## Broken / missing for an AI agent

- `enroll_ecosystem_market` **only blocks** on `no_field`/`unknown_field` (`advanced-systems.ts:1304-1313`). Missing practice evidence or excess acres are returned as `pendingEvidence` warnings (`:1390-1392`) and enrollment still proceeds with the fee charged. Paper-only enrollment is therefore possible at this stage; it is defeated later because verification rejects records with no matching agent-filed operations (stage 4). Medium design gap — the "gate" is deferred rather than enforced at enrollment.
- `enrollLandEnterprise` does not require a performed conservation practice or check for an active `cropStand` on a cropping-restricting easement; an easement can be taken on a planted field (agronomy skips `enterpriseUse` fields), so seed may be wasted. Out-of-scope-adjacent but noted (Low).

## How to fix

Make `ecosystemFieldPracticeEligible` failures (missing filed actions, acres > field) a hard `FIELD_PRACTICE_INELIGIBLE` rejection at enrollment with `enablingTool:'file_log_entry'`, and keep `pendingEvidence` only for evidence that can legitimately accrue after enrollment. Add a `cropStand` guard to `enrollLandEnterprise` for `restrictsCropping` kinds.
