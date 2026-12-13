# Stage 2 - Enrollment

Can the agent enroll land, does enrollment mutate state, and is it gated by practice?

Two distinct enrollment families are in scope: **land enterprises** (conservation easement,
hunting lease) via `enrollLandEnterprise`, and **ecosystem-credit programs** via the two
ecosystem enrollment tools.

## Public surface

| Tool | Location | Phase |
| --- | --- | --- |
| `enroll_land_enterprise` | `src/farmbench/tools/registry/land-enterprises.ts` (order 24.6) | `M/A/E` |
| `terminate_land_enterprise` | same group (order 24.7) | `M/A/E` |
| `get_land_enterprise_status` | same group (order 24.8) | `*` |
| `enroll_ecosystem_market_season` | `src/farmbench/tools/registry/programs.ts` (order 24.4) | `M/A/E` |
| `enroll_ecosystem_market` | `src/farmbench/tools/registry/advanced-systems.ts` (order 123) | `*` |
| `cancel_ecosystem_enrollment` | `src/farmbench/tools/registry/programs.ts` (order 24.5) | `M/A/E` |

## What the design docs promise

`lat.md/land-water.md#Reconsidered land enterprises` says `enrollLandEnterprise` books the
payment, records a stewardship or safety notice, and takes easement acres out of crop
development through `field.enterpriseUse`, which agronomy skips; termination claws back a
fifth of the payment. `lat.md/marketing-channels.md#Ecosystem markets` says
`ecosystemPracticeEligible` gates enrollment, eligibility requires the program's exact
practice and crop id, and duplicate/stacking guards allow one claim per field-year.

## Source trace

### Land enterprises

- `enrollLandEnterprise` validates kind, field, acres (`0 < acres <= field.acres`), the
  enrollment cap, an existing unexpired enrollment on the same field, and an occupied
  `enterpriseUse` for cropping-restricted programs; it prorates the annual payment by
  remaining days and posts a credit to the program account / debit to cash
  (`land-enterprises.ts:174-244`).
- `terminateLandEnterprise` applies `EARLY_EXIT_CLAWBACK_SHARE` = 0.2 (`land-enterprises.ts:113`).
- Night advances duties and expiry through `advanceLandEnterpriseNight`/`sweepExpiredLandEnterprises`.

**Verdict:** exposed, reachable, functional. It is a real state mutation with practice duties,
a cropping restriction and a clawback. The payment is prorated to the remaining season, so a
late enrollment pays proportionally rather than the full annual band.

### Ecosystem markets (one-season path, the in-horizon path)

`enroll_ecosystem_market_season` (`programs.ts:1509-1685`) does, in order:

1. catalog program lookup (`UNKNOWN_PROGRAM`);
2. `ecosystemShortTermProgram` forces `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` = 1;
3. `ecosystemFieldPracticeEligible(state, {fieldId, acres, practice})`, which requires a known
   field, `acres <= field.acres`, and agent-filed operations-log actions matching the
   practice's required actions (`ecosystem-markets.ts:243-276`, `verification.ts:604-637`);
4. duplicate guard `ecosystemEnrollmentDuplicate` -> `ALREADY_ENROLLED`;
5. stacking guard `ecosystemStackingConflict` -> `PROGRAM_CONFLICT`;
6. record-id uniqueness, record construction, cash check, and a real
   `professional_fees`/`cash` ledger post before the record is appended
   (`programs.ts:1528-1683`).

### Ecosystem markets (catalog-term path)

`enroll_ecosystem_market` (`advanced-systems.ts:1919-2040`) checks only field existence
(`no_field`/`unknown_field`, `advanced-systems.ts:1951-1960`) and then constructs the record.
It does **not** reject `acres_exceed_field`, missing practice evidence, a duplicate record id,
an existing same-program enrollment, or a stacking conflict; it returns the failed reasons as
`pendingEvidence` and still charges the registry fee.

## What works

- The one-season path is a genuine practice-gated mutation: without a filed practice action it refuses before charging.
- Fee settlement is a balanced ledger posting, and the record persists with term end dates.
- Land enterprises are fully state-backed with duties, cropping exclusion and clawback.

## What is broken or missing for an AI agent

- **Two enrollment tools with different guards** (`ECO-03`): an agent that picks the catalog-term tool can stack claims and pay fees for records that verification later rejects.
- **Crop eligibility is caller-declared** (`ECO-02`): `cropId` is validated against the program and then discarded; `EcosystemMarketRecordState` has no crop field (`advanced-systems-state.ts:294-319`), and verification never re-checks the field's actual stand.
- **Claimed acres are not practice acres** (`ECO-05`): the only bound is `record.acres <= field.acres`.
- **Cancelling an unverified enrollment is a no-op** (`ECO-11`): `cancel_ecosystem_enrollment` returns `OK` with `cancelled: false` and the unchanged status because `ecosystemPermanenceClawback` reports `status: 'verified'` for any non-verified record (`ecosystem-markets.ts:785-824`; `programs.ts:1719-1814`). The field-year stays occupied until expiry.
- **No readout of available programs** in `get_ecosystem_markets` (`ECO-14`).

## Readiness

Enrollment mutates state and is practice-gated on the season path, but integrity rests on the agent's own log entries and caller-declared crop and acres. Paper-only enrollment is reachable through the legacy tool.

## Fixes

`findings-and-fixes.md` ECO-02, ECO-03, ECO-05, ECO-11, ECO-14.
