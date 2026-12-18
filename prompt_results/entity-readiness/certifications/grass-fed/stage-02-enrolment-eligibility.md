# Stage 2 - Enrolment and eligibility

**Verdict: Partially functional.** Enrolment is a real state-gated mutation that charges the catalog fee once, records a dated status and posts nothing on rejection. It has a reachable harness-fault input (`GFA-01`), its per-acre fee is decoupled from the uncapped livestock premium (`GFA-02`), and its grazing gate ignores the pasture/paddock state that the same module's observation treats as grazing (`GFA-05`).

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard` (40-acre lease field `F-001`, layer herd `H-001`, 10,000,000 cents cash, year 0 day 1 morning tick 0), horizon 365 days / 1,460 ticks.

## What the design intends

`lat.md/compliance-trade.md` (Finance, certification and program authority): certification enrolment refuses a transition that cannot finish in 365 days unless the caller explicitly confirms; `certificationPracticeReady` gates welfare, grazing and habitat claims on state-derived work. The prompt adds: enrolment must be gated by state (acres, crops, history, prior enrolment), charge the published fee and record dated status once; a rejected application posts nothing.

## Trace

1. **Public tool and schema.** `apply_certification` (`src/farmbench/tools/registry/certification.ts` lines 83-253), order 75, domain `certification`, phase `M/A/E`. Closed schema: `certification`, `certificationId`, `certification_id`, `program`, `acres` (`number`, exclusiveMinimum 0), `confirm` (boolean), `answers` (object), `notes` (string).
2. **Registration and availability.** Single entry in `#certificationToolEntries`; no `available(state)` predicate and no `prerequisite`, so `#availableToolsForState` admits it in M/A/E regardless of domain state. `#normalizeToolArgKeys` mirrors `certification_id` to `certificationId`; the handler reads all four id spellings through `stringArgAny`.
3. **Handler.** `apply_certification` resolves the definition from `#definitionsFrom` (catalog plus `#certificationsWithTransitional`), returns `UNKNOWN_CERTIFICATION` if absent, returns `ALREADY_ENROLLED` when an application with the same `certificationId` has derived status other than `expired`, validates `acres` in `(0, totalFieldAcres]`, builds the application, returns `CONFIRM_REQUIRED` for an unreachable transition without `confirm: true`, returns `FIELD_PRACTICE_INELIGIBLE` from `#certificationPracticeReady`, returns `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, and only then posts the ledger entry and appends the application. Evidence: **source-verified**.
4. **Engine mutation.** `#createCertificationApplication` (`src/farmbench/engine/certifications.ts` lines 852-888) requires finite positive acres, computes `feeCents = Math.round(fee_cents_per_acre * acres)`, rejects a non-safe or negative fee, and for `transition_years = 0` stores `status: 'certified'`, `startedAt: clock`, `certifiedAt: clock`. `#certificationStatus` derives status from the clock, so the stored label is not trusted.
5. **Ledger and NAV.** The handler posts debit `marketing` / credit `cash` for `feeCents` and recomputes `finance.cashCents` from the ledger. `src/farmbench/engine/scoring.ts#computeDetailedNav` adds `certificationNavCents = +feeCents` for a certified application (and `-feeCents` for a suspended one), so in the holding basis the fee is cash-neutral to NAV; the forced basis applies a 0 haircut (`#FORCED_LIQUIDATION_HAIRCUTS.certification`).
6. **Persisted state and invariants.** `extendedSystems.certifications.applications` holds `{id, certificationId, status, startedAt, certifiedAt?, expiresAt?, acres, feeCents, recordCount, records?, lastAuditYearIndex?, lastAuditPassed?, suspendedUntilDay?, suspendedUntilYearIndex?}` (`src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState`). `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` validates ids, status enum, positive acres, safe fee, record bounds and dates; it does not require `certifiedAt` to agree with `startedAt + transition`.
7. **Observation.** `grassFedCertificationView` publishes the application status, `recordsComplete`, `recordCount`, `expectedRecords` and `eligibility` (computed by the same `#certificationPracticeReady`). `get_certifications` publishes per-application status and audit fields, and `complianceRequirements` (`src/farmbench/engine/compliance.ts` lines 972-990) adds a certification row to `get_nmp_status`.
8. **Rejection rollback.** Every rejection above returns the original `state`; the ledger post is the last step before the application is appended, so a rejected application posts nothing and mutates nothing. Evidence: **source-verified**.

## Eligibility gate detail (grass_fed)

`#certificationPracticeReady` lines 471-489: the grass-fed branch is ready when some herd has `housing === 'range'`, or `extendedSystems.forage.fields` is non-empty, or some field's current stand is a forage crop (`isForageCropId` = `alfalfa` or `cover_mix`). It deliberately skips the generic `hasCommodity` check. It does **not** read `field.pastureAcres`, `state.paddocks` or `herd.paddockId`, although `grassFedCertificationView` counts `pastureAcres` and `paddockId` as grazing evidence and `assign_pasture` (`src/farmbench/tools/registry/housing.ts#invokeAssignPasture`) writes exactly `pastureAcres`/`forageKgHa` (`rotate_pasture` writes `paddockId`). So the natural grazing workflow does not satisfy the enrolment gate unless the herd is separately moved into `pasture`/`freerange` housing (`#moveHerd` maps those kinds to `housing: 'range'`) or a forage stand/forage harvest record exists.

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| One registry entry, correct domain/phase, provider-visible | `tools/registry/certification.ts#certificationToolEntries`, `tools/registry.ts#availableToolsForState` | source-verified | pass |
| Schema admits id aliases, acres and confirm | `tools/registry/certification.ts` lines 89-101 | source-verified | pass |
| Duplicate prior enrolment blocked | handler lines 122-136 | source-verified | pass |
| Acres bounded by farm field acres | handler lines 137-152 | source-verified | pass |
| Published fee charged once | handler lines 188-214; `#createCertificationApplication` | source-verified | pass |
| Dated status recorded once | `#createCertificationApplication`; `#certificationStatus` | source-verified | pass |
| Rejected application posts nothing | all rejection returns precede the ledger post | source-verified | pass |
| Grazing gate is state-derived | `#certificationPracticeReady` | source-verified | partial - ignores pasture/paddock (GFA-05) |
| Fee cannot round to zero safely | `#createCertificationApplication`, `postLedgerEntry` | source-verified | fail (GFA-01) |
| Fee and premium are economically coupled | `#certificationPremiumPct` | source-verified | fail (GFA-02) |

## Findings

- **GFA-01 (Critical)** - `apply_certification` with `acres < 0.0004167` rounds `feeCents` to 0 and `postLedgerEntry` throws `TypeError` (ledger entries must be positive), classified `HARNESS_ERROR`; the attempt becomes non-rankable. Full fix and regressions in `findings-and-fixes.md`.
- **GFA-02 (High)** - the fee scales with caller-chosen acres but the livestock premium is never acreage-prorated, so 0.001 acre (1 cent) buys the full 10% premium.
- **GFA-05 (Medium)** - the grazing gate ignores `pastureAcres`/`paddockId`, which the observation and grazing paths treat as grazing.
