# Findings and fixes — ecosystem credit integrity

No Critical or High findings. One Medium and two Low, all source-verified (original) -> two Medium and four Low after the enhancement pass.

## FB55-M1 — Verification is a traceability proxy, not measured stewardship

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts:200` (`ecosystemEvidenceValid`), `:498` (`verifyEcosystemCreditsFromState`)
- Why: The "practice" is confirmed by matching operation names in the operations log against the record's practice (`entry.action === action && entry.targetId === evidence.fieldId`). A field that merely has logged a `plant`/`spray` action can satisfy a carbon or water-quality program without any measured outcome (soil carbon, nutrient load). Credits are still units × rate from acres, independent of the outcome.
- Exact fix: Require a state-derived outcome delta for each program kind (e.g. soil-test organic-matter change for carbon, edge-of-field nutrient balance for water quality, habitat acreage from certification records for biodiversity) and gate `creditsIssued` on it, not just on the log row.
- Regression scenario (positive): a carbon record on a field with no preceding soil-test delta is rejected or discounted.
- Regression scenario (negative): a record with a valid outcome delta and filed operations still verifies exactly as today.
- Re-verified: `src/farmbench/engine/ecosystem-markets.ts:200`, `:217-225`, `:498` (source-verified). The gate matches `entry.action === action && entry.targetId === evidence.fieldId` (`:218-225`) and credits are acreage × years × rate with no outcome term (`:129-149`).
- Fix assessment: Valid as written. Improvement: put the outcome reader beside `ecosystemEvidenceKind` (`src/farmbench/engine/ecosystem-markets.ts:323`) so soil-test and remote-sensing programs reuse one outcome path instead of gaining a fourth ad-hoc branch; keep the operations-log match as a secondary traceability gate.

## FB55-L1 — `enrollLandEnterprise` is a land lease, not ecosystem enrollment

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/land-enterprises.ts:169`
- Why: The prompt's "Enrollment: enrollLandEnterprise" is a land-enterprise easement/hunting-lease enrollment posting an annual payment; ecosystem credit enrollment is the separate `enroll_ecosystem_market` action (`src/farmbench/tools/registry/advanced-systems.ts:1579`). The naming invites the agent to the wrong tool.
- Exact fix: Keep both, but make the ecosystem path discoverable from the credit docs/observation (`enablingTool: 'enroll_ecosystem_market'`) and do not describe land-enterprise leases as credit enrollment.
- Regression scenario (positive): a credit-seeking agent following the observation hint reaches `enroll_ecosystem_market`.
- Regression scenario (negative): a land-enterprise lease still books its annual payment unchanged.
- Re-verified: `src/farmbench/engine/land-enterprises.ts:169` and `src/farmbench/tools/registry/advanced-systems.ts:1579` both exist (source-verified); the one-season credit entry point is `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts:1013`). The credit observation exposes only a verified-credit count, with no `enablingTool` (`src/farmbench/engine/observe-views.ts:1620`).
- Fix assessment: Valid as written.

## FB55-L2 (Low, corrected) — One-year term can settle without permanence exposure

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts:784` (`ecosystemPermanenceClawback`), `:36` (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`)
- Why: Clawback returns zero unless the record carries `permanenceYears` and `yearsHeld < permanenceYears` (`:793`). The one-season short option exists so settlement is reachable in 365 days, but a record enrolled under it can be paid and expired with no permanence check.
- Exact fix: Stamp `permanenceYears` from the catalog on every verified record (even the short option) so early exit is priced, or disclose the short option as non-permanent in the record and NAV.
- Regression scenario (positive): cancelling a verified short-term record within its permanence window claws back 2× paid.
- Regression scenario (negative): a record held past its permanence window cancels with zero clawback.
- Re-verified: `src/farmbench/engine/ecosystem-markets.ts:36`, `:784`, `:793` exist (source-verified).
- Correction: enrollment already stamps `permanenceYears: Math.min(program.permanence_years, contractYears)` (`src/farmbench/engine/ecosystem-markets.ts:188`), so a short-option record carries `permanenceYears = 1` and "a record without that field" is not reachable from the enrollment tools. The defect is narrower and still real: term-end expiry settles the quote with no permanence check (`:666-758`), and cancellation is the only clawback path (`src/farmbench/tools/registry/programs.ts:1212`), whose `yearsHeld` is a bare year difference without the day adjustment of `ecosystemYearsHeld` (`src/farmbench/engine/ecosystem-markets.ts:826-833`; caller `src/farmbench/tools/registry/programs.ts:1208-1211`).
- Fix assessment: Partially already implemented (`permanenceYears` stamping at `:188`); the disclosure half is open.
- Improved fix: Make term-end settlement consult permanence, or mark the short option explicitly non-permanent in the record, the settlement quote and NAV; and reuse `ecosystemYearsHeld` in the cancel tool so projection and cancellation agree on years held. Regression: a short-option record settled at term end still shows its non-permanence in NAV; a mid-year cancellation and `get_ecosystem_markets` projection report the same `yearsHeld`.

## New findings (enhancement pass)

## NEW-01 - Primary enrollment tool skips the duplicate and stacking guards

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts:1604-1688` (`enroll_ecosystem_market`) vs `src/farmbench/tools/registry/programs.ts:1060-1095` (`enroll_ecosystem_market_season`)
- Why: The season tool rejects a duplicate program-field-year (`ecosystemEnrollmentDuplicate`) and any active record on the same field-year (`ecosystemStackingConflict`); the primary `enroll_ecosystem_market` tool performs neither check and appends the record after charging the registry fee (`advanced-systems.ts:1652-1692`). A second enrollment on the same field-year therefore pays a second fee and makes `verifyEcosystemCreditsFromState` reject *every* record on that field with `PROGRAM_CONFLICT` (`src/farmbench/engine/ecosystem-markets.ts:534-547`), so the credits can never be verified.
- Exact fix: Factor the duplicate/stacking checks into one `ecosystemEnrollmentBlocker(state, programId, fieldId)` helper and call it from both enrollment tools before the fee is posted.
- Regression scenario (positive): a second enrollment for the same program/field/year returns `ALREADY_ENROLLED`, and a different program on the same field-year returns `PROGRAM_CONFLICT`, with no ledger entry.
- Regression scenario (negative): the first enrollment on a clean field still succeeds and verifies.

## NEW-02 - Manual settlement once-guard is a free-text note

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-systems.ts:1807`, `:1845`; `src/farmbench/engine/ecosystem-markets.ts:359-365`
- Why: `settle_ecosystem_credits` dedupes and marks settlement only through `note === 'credits settled'`; it never writes `settledYearIndex`/`settledDay` (those are written only by the expiry path, `ecosystem-markets.ts:725-727`). `ecosystemCreditsSettled` treats the note as settled and `financial-lifecycle.ts:249` reads the note too. Consequence: after a manual settlement, a later-year re-verification of the same record can never be paid - the settle tool returns `ALREADY_SETTLED` and expiry skips settlement - and any path that drops or rewrites the note could re-pay the record. This is the prompt's "settlement still keys on a free-text note marker" caveat, which `verification.md` had dismissed.
- Exact fix: In `settle_ecosystem_credits`, stamp `settledYearIndex`/`settledDay` and gate on `ecosystemCreditsSettled`'s typed fields; post through a ledger once-key such as `ecosystem-settle:<recordId>:<year>`.
- Regression scenario (positive): settling twice in one year pays once; a record re-verified in a later year can settle again.
- Regression scenario (negative): clearing the note on an already settled record does not re-pay it.

## NEW-03 - Two independent expiry-settlement implementations

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts:666-758` (`expireEcosystemRecordsForState`, called from `src/farmbench/engine/compliance.ts:321`) and `src/farmbench/engine/financial-lifecycle.ts:242-325`
- Why: The same verified-at-term-end settlement is implemented twice with different guards and prices: the compliance path settles from the recorded `settlementQuoteCents` and writes typed once fields; the lifecycle path recomputes `ecosystemCreditPaymentCents`, checks only the note, and - when `ecosystemPrograms` is not supplied - silently expires a verified record without payment (`financial-lifecycle.ts:253-256`, `:297-312`). Today they do not double-pay only because each path leaves the note that the other checks; that is an accident of shared free text, not an ownership boundary.
- Exact fix: Give settlement one owner (the ecosystem engine helper), have the lifecycle path delegate to it, and delete the duplicate arithmetic.
- Regression scenario (positive): a verified record at term end is paid exactly once, with and without the optional ecosystem program definitions.
- Regression scenario (negative): a record already settled manually is expired without a second payment.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| FB55-M1 | Medium | Confirmed |
| FB55-L1 | Low | Confirmed |
| FB55-L2 | Low | Corrected (reason narrowed; defect still real) |
| NEW-01 | Medium | New - enrollment guard asymmetry |
| NEW-02 | Low | New - note-marker settlement once-guard |
| NEW-03 | Low | New - duplicate expiry-settlement owners |

Counts: confirmed 2, corrected 1, invalidated 0, new 3. Overall verdict unchanged: Partially functional.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ECO-CLAWBACK` - Eco clawback caps at cash, accrues payable, day-adjusted years-held. Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`. Test: `tests/unit/engine/enh-eco-clawback.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| FB55-M1 | Medium | OPEN | Verification still gates on logged practice actions and evidence presence (`ecosystemEvidenceValid`, `src/farmbench/engine/ecosystem-markets.ts:200-226`), and credits stay acres × years × rate with no outcome delta (`:129-149`). |
| FB55-L1 | Low | OPEN | `enrollLandEnterprise` is still the land-enterprise lease (`src/farmbench/engine/land-enterprises.ts:169`) and the credit observation still carries no `enablingTool` (`src/farmbench/engine/observe-views.ts:1620`). |
| FB55-L2 | Low | OPEN | FIX-ECO-CLAWBACK landed the day-adjusted cancel path and cash-capped payable (`src/farmbench/tools/registry/programs.ts:1705`, `:1726-1769`); term-end expiry still settles with no permanence check (`src/farmbench/engine/ecosystem-markets.ts:666-758`). |
| NEW-01 | Medium | OPEN | `enroll_ecosystem_market` still skips the duplicate/stacking guards the season tool uses (`src/farmbench/tools/registry/advanced-systems.ts:1777-1857`; guards at `src/farmbench/tools/registry/programs.ts:1558-1592`). |
| NEW-02 | Low | OPEN | `settle_ecosystem_credits` still dedupes and marks on `note === 'credits settled'` with no typed settle fields or ledger once-key (`src/farmbench/tools/registry/advanced-systems.ts:1964`, `:2002`). |
| NEW-03 | Low | OPEN | Expiry settlement still has two owners: `src/farmbench/engine/financial-lifecycle.ts:242-325` recomputes and can expire a verified record unpaid, alongside `src/farmbench/engine/ecosystem-markets.ts:666-758`. |
<!-- closure-pass:end -->
