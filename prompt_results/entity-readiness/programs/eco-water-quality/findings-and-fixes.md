# Findings and fixes - `eco-water-quality`

Severity counts: Critical 0, High 3, Medium 3, Low 2.

## EW-P1-01 - Season enrollment collapses the 3-year contract to 1 year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:408-415`, `36`, `68-75`, `188`.
- **Why it matters:** `ecosystemEnrollmentRecordForSeason` forces `contractYears = 1`, so `permanenceYears = min(3, 1) = 1`. The documented three-year water-quality term and permanence are not represented on the season path; a clawback after one year sees the term as satisfied.
- **Fix:** keep `permanenceYears` from the catalog row and let the season option only shorten the settlement horizon; or expose the shortened term explicitly in the record and readout.
- **Positive regression:** a season record reports `termYears: 1` but `permanenceYears: 3`.
- **Negative regression:** cancelling before year 3 triggers the permanence clawback.
- **Enhancement disposition:** Confirmed - `ecosystemEnrollmentRecordForSeason` forces
  `contractYears = 1` (`ecosystem-markets.ts:408-415`) and `permanenceYears` becomes
  `min(3, 1) = 1` (`:188`) (source-verified). Shared root cause with
  `eco-carbon-cover/EC-P1-05` and `eco-biodiversity/EB-02`.

## EW-P1-02 - Stacking guard is start-year-only, not acre-year
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:287-298`, used `434-448`, `534-547`.
- **Why it matters:** comparing only `startedYearIndex` lets a 3-year water-quality contract (years 1-3) overlap a carbon or biodiversity contract started in year 2 on the same field. This is the open EB-01/EW-01 acre-year stacking caveat.
- **Fix:** compare active intervals `[startedYearIndex, endsYearIndex]` for the claimed year.
- **Positive regression:** an overlapping carbon claim in year 2 is rejected.
- **Negative regression:** a claim on a different field or after the interval ends is allowed.
- **Enhancement disposition:** Confirmed - `ecosystemStackingConflict` compares
  `record.startedYearIndex === yearIndex` only (`ecosystem-markets.ts:287-298`), used at
  `:434-448`, `:534-547` (source-verified). Shared with `eco-biodiversity/EB-01` and
  `eco-carbon-cover/EC-P1-02`.

## EW-P1-03 - Catalog-contract enrollment skips duplicate/stacking guards
- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/advanced-systems.ts:1610-1652`.
- **Why it matters:** `enroll_ecosystem_market` checks only `no_field`/`unknown_field`, charges the registry fee, and persists a record that verification later rejects with `PROGRAM_CONFLICT` - a non-recoverable fee loss.
- **Fix:** call `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` before charging the fee.
- **Positive regression:** a clean field enrolls.
- **Negative regression:** a duplicate returns `ALREADY_ENROLLED`/`PROGRAM_CONFLICT` with no fee.
- **Enhancement disposition:** Confirmed - `enroll_ecosystem_market`
  (`advanced-systems.ts:1576-1703`) filters only field reasons (`:1610-1619`) and posts the
  fee (`:1660-1689`) with no guard (source-verified). Shared with
  `eco-biodiversity/EB-05` and `eco-carbon-cover/EC-P1-01`: one shared fix.

## EW-P1-04 - `programStackingAllowed` is not the ecosystem stacking gate
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/programs.ts:78-115`; ecosystem gate `engine/ecosystem-markets.ts:287-298`.
- **Why it matters:** the prompt (and any doc echoing it) says `programStackingAllowed` prevents overlapping carbon/biodiversity claims. That function only handles FSA program-id pairs and has no ecosystem caller. An auditor or agent trusting it would miss that ecosystem stacking is enforced elsewhere and only at the start year.
- **Fix:** correct the design doc/prompt to name `ecosystemStackingConflict`, and strengthen it per EW-P1-02.
- **Positive regression:** the doc names the real symbol.
- **Negative regression:** n/a (documentation).
- **Enhancement disposition:** Confirmed - `programStackingAllowed` (`engine/programs.ts:108-115`)
  delegates to `programStackingConflict` (`:78-105`), whose conflict set is only
  arc/plc/crp/eqip pairs; its callers are `tools/registry/programs.ts` (`:327`, `:509`,
  `:546`, `:816`, `:979`) and `tools/registry/leases.ts:2049`, with no ecosystem caller
  (source-verified). The ecosystem guard remains `ecosystemStackingConflict`.

## EW-P1-05 - NAV does not net a pending permanence clawback
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:581-598`, `772-781`, `836-847`; `engine/scoring.ts:155`.
- **Why it matters:** verified-unsettled records are scored at full value minus fee, while `ecosystemPendingClawbackCents` is only shown in the observation view. A record inside its permanence window is over-scored.
- **Fix:** subtract the pending clawback in the scoring bucket.
- **Positive regression:** a mature record scores full value.
- **Negative regression:** a fresh record scores net of the pending clawback.
- **Enhancement disposition:** Confirmed - `ecosystemCreditsNavCents`
  (`ecosystem-markets.ts:581-598`) never subtracts `ecosystemPendingClawbackCents`
  (`:836-847`), which only the observation reads (`advanced-systems.ts:271-291`);
  `scoring.ts:155` is the bucket (source-verified). Also `eco-carbon-cover/EC-P1-03` and
  `eco-biodiversity/NEW-02`.

## EW-P1-06 - Two public enrollment tools for one capability
- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `tools/registry/advanced-systems.ts:1576-1702`; `tools/registry/programs.ts:1013-1176`.
- **Why it matters:** the Exposed gate wants exactly one registry entry; the two tools differ in term and integrity, so an agent cannot tell which is authoritative.
- **Fix:** one tool with a `term` option, or hide one behind an alias.
- **Positive regression:** one tool serves both terms.
- **Negative regression:** the duplicate name no longer resolves.
- **Enhancement disposition:** Confirmed - both tools persist into the same record set
  (`advanced-systems.ts:1576-1703`; `programs.ts:1010-1176`) (source-verified). Shared with
  `eco-carbon-cover/EC-P1-04`.

## EW-P1-07 - The `lb-N-reduced` unit is not modeled
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/ecosystem-markets.ts:40-47`, `129-149`; catalog row.
- **Why it matters:** credits are `acres * 12` from a hardcoded kind table, and payment is `credits * price`; the catalog `credit_unit` never participates. The "own unit" claim is cosmetic.
- **Fix:** carry the unit on the record and derive credits from the catalog (or document the engine table as authoritative).
- **Positive regression:** the settled record reports `credit_unit: lb-N-reduced`.
- **Negative regression:** an unknown kind is rejected instead of defaulting.
- **Enhancement disposition:** Confirmed - the kind table (`ecosystem-markets.ts:40-47`)
  drives `ecosystemCreditUnits` (`:129-149`); the catalog unit is copied at verification
  (`:396`) but never used (source-verified).

## EW-P1-08 - Cancellation `yearsHeld` disagrees with observation
- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/programs.ts:1208-1211` vs `engine/ecosystem-markets.ts:825-833`.
- **Why it matters:** the cancel tool counts whole years without a day adjustment; `ecosystemPendingClawbackCents` uses a day-aware count. Observed pending clawback can differ from the actual clawback on the same day.
- **Fix:** use `ecosystemYearsHeld` in the cancel handler.
- **Positive regression:** observation and cancellation agree on a pre-anniversary day.
- **Negative regression:** a post-anniversary day still counts the full year.
- **Enhancement disposition:** Confirmed - `yearsHeld = max(0, yearIndex - startedYearIndex)`
  (`programs.ts:1208-1211`) versus the day-aware `ecosystemYearsHeld`
  (`ecosystem-markets.ts:825-833`) (source-verified).

## New findings (enhancement pass)

## NEW-01 - Eligible-crop gate trusts a caller label that is never persisted

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`), `#ecosystemEnrollmentRecord` (`:152-190`); `src/farmbench/tools/registry/programs.ts:1039`, `src/farmbench/tools/registry/advanced-systems.ts:1630`
- **Why it matters**: `cropId` is a caller argument checked only against `eligible_crop_ids`, never against the field's crop stand, and never stored on the record (`advanced-systems-state.ts:291-316`). An agent can claim nutrient-management credits on a field growing a non-eligible crop by passing an eligible id.
- **Exact fix**: derive the crop from persisted state (`state.fields.find((f) => f.id === fieldId)?.cropStand?.cropId`) in both enroll handlers and persist it for verification.
- **Regression scenarios**:
  - Positive: a corn field claims `cropId: 'corn'` -> `OK`.
  - Negative: a corn field claims `cropId: 'oats'` -> `VALIDATION_ERROR` with `crop_field_mismatch`.
- **Cross-report**: shared with `eco-biodiversity/NEW-01` and `eco-carbon-cover/NEW-01`.

## NEW-02 - Settlement note guard is lifetime, not per crop year

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits` (`:1807-1809`, `:1845`); `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled` (`:358-365`), `#expireEcosystemRecordsForState` (`:681-689`), `#ecosystemCreditsNavCents` (`:581-598`)
- **Why it matters**: a 3-year catalog enrollment verifies one crop year at a time, but the first settlement writes the permanent note `credits settled`. Later-year verifications overwrite `creditsIssued` while the note persists, so the settle tool answers `ALREADY_SETTLED`, the Night sweep skips the record, and NAV excludes it: years 2-3 can never be paid. `lat.md/marketing-channels.md:69` claims typed year/day fields are stamped, which the manual path does not do.
- **Exact fix**: use a per-record-year ledger once-key (e.g. `ecosystem-settle:<recordId>:<yearIndex>`) and a year-aware `ecosystemCreditsSettled(record, yearIndex)`; stamp `settledYearIndex`/`settledDay` in both settle paths.
- **Regression scenarios**:
  - Positive: verify and settle in year 1, verify again in year 2 -> the second settlement pays once.
  - Negative: re-settling the same year returns `ALREADY_SETTLED` and posts nothing.
- **Cross-report**: same root cause as `eco-biodiversity/EB-07` and `eco-carbon-cover/EC-P1-06`.

## NEW-03 - `cancel_ecosystem_enrollment` reports success without cancelling

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (`:1186-1284`); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (`:601-621`), `#ecosystemPermanenceClawback` (`:784-823`)
- **Why it matters**: the handler always returns `code: 'OK'`, `cancelled: true`, but the record only becomes `cancelled` when the clawback status is `cancelled`. Non-verified records, or verified records past permanence with no `reversalPct`, are unchanged while the agent is told the cancellation succeeded. The clawback is also computed from `creditsIssued` even if never settled, so it can fine twice money the farm never received.
- **Exact fix**: report `cancelled` from the resulting record status, return specific codes (`NOT_VERIFIED`, `PERMANENCE_SATISFIED`, `ALREADY_EXPIRED`), and claw back only settled credits.
- **Regression scenarios**:
  - Positive: cancelling a verified in-breach record returns `cancelled: true` and the 2x fine.
  - Negative: cancelling an enrolled-only or verified-but-unsettled record posts no fine and does not claim success.

## NEW-04 - Caller-supplied `recordId` collides unchecked and the duplicate-id invariant cannot catch it

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/advanced-systems.ts:1621-1623`, `src/farmbench/tools/registry/programs.ts:1096-1098`; `src/farmbench/engine/state/invariants-advanced-systems.ts:928-965`
- **Why it matters**: both enroll tools append an arbitrary caller `recordId` without checking existing ids. `assertEcosystemRecord` looks like it rejects duplicates (`ids.has(record.id)`, `:935`), but it never adds an id to the set (`ReadonlySet` parameter; the loop at `:918-921` has no `add`), so the guard is a no-op and duplicates persist. By-id tools address only the first record, while verify/settle map over every record with that id (`advanced-systems.ts:1766-1768`, `:1856-1858`) and overwrite both, silently losing the second record's credits.
- **Exact fix**: reject an existing `recordId` with `VALIDATION_ERROR` before building the record (or always auto-generate it), and register validated ids (`ids.add(record.id)`) so the invariant detects duplicates from any source.
- **Regression scenarios**:
  - Positive: a fresh id enrolls and stays addressable.
  - Negative: reusing an id returns `VALIDATION_ERROR`, state unchanged; two same-id records fail the invariant.

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| EW-P1-01 | Confirmed (High) |
| EW-P1-02 | Confirmed (High) |
| EW-P1-03 | Confirmed (High) |
| EW-P1-04 | Confirmed (Medium) |
| EW-P1-05 | Confirmed (Medium) |
| EW-P1-06 | Confirmed (Medium) |
| EW-P1-07 | Confirmed (Low) |
| EW-P1-08 | Confirmed (Low) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Medium) |
| NEW-03 | New (Medium) |
| NEW-04 | New (Medium) |

Counts: 8 confirmed, 0 corrected, 0 invalidated, 4 new. Runtime not re-probed: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ECO-CLAWBACK` - Eco clawback caps at cash, accrues payable, day-adjusted years-held. Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`. Test: `tests/unit/engine/enh-eco-clawback.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
