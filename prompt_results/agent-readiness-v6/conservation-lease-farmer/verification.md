# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe, `bun test`, or full check-chain run was executed.

## Source symbol anchors (prompt §4)

| Anchor | File present | Symbol present | Exported | Line |
|---|---|---|---|---|
| `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` | yes | yes | yes | 59 |
| `src/farmbench/engine/land-enterprises.ts#publishedLandEnterpriseBands` | yes | yes | yes | 81 |
| `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` | yes | yes | yes | 223 |
| `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty` | yes | yes | yes | 508 |
| `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` | yes | yes | yes | 410 |
| `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight` | yes | yes | yes | 579 |
| `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises` | yes | yes | yes | 365 |
| `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts` | yes | yes | yes | 688 |
| `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView` | yes | yes | yes | 776 |
| `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket` | yes | yes | yes | 818 |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | yes | 31 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 1282 |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes | yes | 755 |
| `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` | yes | yes | yes | 19 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 150 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 1408 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 2045 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 5509 |
| `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` | yes | yes | yes | 2189 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 256 |
| `src/farmbench/engine/scoring.ts#assembleNav` | yes | yes | **no (intentional internal, called by `navCore` at 1132)** | 992 |

## Tool surface checks (source-verified)

| Tool | Registry order | Domain | Phase | Read-only | Admission | Exported schema includes handler keys |
|---|---|---|---|---|---|---|
| `enroll_land_enterprise` | 158 | `operations` | `M/A/E` | no | admitted | `field_id`, `kind`, `acres`, `action`, `verb` (`fieldId` mirrored by `normalizeToolArgKeys`) |
| `terminate_land_enterprise` | 159 | `operations` | `M/A/E` | no | admitted | `enrollment_id`, `action`, `verb` |
| `honour_land_enterprise_duty` | 159.5 | `operations` | `M/A/E` | no | admitted | `enrollment_id`, `duty_code`, `action`, `verb` |
| `get_land_enterprise_status` | 160 | `operations` | `*` | yes | admitted | `enterpriseId`, `yearIndex`, paging/filter keys |

- `TOOL_REGISTRY` construction throws on duplicate tool names; static
  introspection of `providerVisibleTools()` found exactly one entry for each of
  the four names.
- `availableToolsForState` admits all four in M/A/E (status in every phase); no
  entry has a `prerequisite` or `available` predicate.
- `validateToolArgs` uses the closed `operations` migration validation schema
  (`additionalProperties:false`) for these generated-schema tools; every handler
  key and camelCase alias is present in the accepted `ALL_TOOL_ARG_KEYS` set.
- `dry_run` is accepted because `operations` is a `DRY_RUN_DOMAIN`.

## Night / scheduler wiring checks

- `createStandardSystems` pushes `createEventSystem(options.events)` only when
  the events catalog is supplied; the public dispatcher session always passes
  `events: sessionRun.catalog.events` (`dispatcher.ts:457`).
- `createEventSystem.run` calls `advanceLandEnterpriseNight(next, clock)` only
  when `clock.phase === 'night'` (`events.ts:1234`); this applies identically to
  owner-only and crew farms (crew is not a gating input).
- `advancePhase` rolls `yearIndex` to `yearIndex+1` at the end of day 365 night,
  so the expiry sweep runs on the year-boundary Night tick.

## NAV / ledger checks

- Enrollment posts `gov_payments`/`other_income` credit against `cash` debit
  with once-key `land-payment:<id>`; `postLedgerEntry` rejects unbalanced entries.
- `landEnterpriseReceivable` is a memo bucket applied at par and deliberately
  **excluded** from `assembleNav.total` and `navAssetTotalCents`; the payment is
  already in `cash`. `reconcileNavBreakdown` reconciles without it.
- `lat.md/scoring.md:41` documents this exclusion, matching the code.

## Observation / alert checks

- `v6ObservationViews` embeds `landEnterpriseStatusView(state)` at
  `observe.ts:837` into `observation.v6.landEnterprise`.
- `observe-views.ts:7620` appends `landEnterpriseAlerts(state)` to the alert
  fan-in; `selectPromptAlerts` ranks by severity and keeps unacknowledged duty
  alerts (medium) with `enablingTool:'honour_land_enterprise_duty'`.
- `LAND_ENTERPRISE_BREACH` alert mapping at `observe-alerts.ts:5645` is wrong
  (CF-07).

## Invariant checks

- `assertLandEnterpriseState` is registered in the invariant hub
  (`invariants.ts:162`) and called after every mutating tool at
  `dispatcher.ts:1660`; a failure is converted to `VALIDATION_ERROR` with
  `reason:'INVARIANT_VIOLATION'` and the state is rolled back.
- Checks cover bounded enrollments (12), unique ids, valid kinds, field
  existence, `0 < acres <= field.acres`, day range 1..365, expiry ordering,
  safe-integer payment, no duplicate active field, and unique `(fieldId, yearIndex)`
  cycle rows with `clawedBackCents <= paidCents`.

## Documentation references checked

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` (Reconsidered land enterprises) | yes |
| `lat.md/crops.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/validity-evidence.md` | yes |
| `lat.md/lat.md`, `lat.md/provenance-integrity.md` | yes |
| root `README.md`, `CHANGELOG.md` | yes |

## Source files cited

- `src/farmbench/engine/land-enterprises.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/zone-fanout.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/profit-opportunities.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/state/field-state.ts`
- `src/farmbench/engine/state/foundation-seams.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/tools/registry/land-enterprises.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-order-harvest.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/providers/prompt.ts`

## Prior-report discrepancy

The previous report in this folder recorded a single "F-01" (assembleNav not
exported) and no functional trace. `assembleNav` is not exported by design
(`scoring.ts:992`) and is called by `navCore`; the prior finding is replaced by
the findings in `findings-and-fixes.md`.

## v6 implementation verification (2026-12-30)

All findings CF-01..CF-09 were implemented in source and verified with narrow,
targeted checks. No full suite, directory-wide type check or golden regeneration
was run.

### Tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/v6-conservation-lease-fixes.test.ts --timeout 30000` | 13 pass / 0 fail |
| `bun test tests/unit/engine/land-enterprises.test.ts tests/unit/w3-land-water.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/enh-slice-15b.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/scoring/wave5-nav-buckets.test.ts --timeout 30000` | 2 pass / 0 fail |
| `bun test tests/land-enterprise-gates.test.ts --timeout 60000` | 7 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-15.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/v6-crop-physics.test.ts --timeout 60000` | relevant `removes only enrolled acres` test passes; 2 unrelated pre-existing failures |

### Tooling checks

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/engine/land-enterprises.ts src/farmbench/engine/agronomy.ts src/farmbench/engine/observe-alerts.ts src/farmbench/tools/registry/land-enterprises.ts src/farmbench/tools/registry-work-order-planting.ts src/farmbench/tools/registry-work-order-harvest.ts src/farmbench/tools/tool-codes.ts` | 0 errors, 6 pre-existing warnings |
| `bunx biome check tests/unit/engine/v6-conservation-lease-fixes.test.ts tests/unit/engine/land-enterprises.test.ts tests/unit/w3-land-water.test.ts tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/enh-slice-15b.test.ts tests/unit/scoring/wave5-nav-buckets.test.ts` | 0 errors |
| `lat check` | 256 pre-existing unmatched `@lat` errors; none on `lat.md/land-water.md` or changed symbols |

### Unrelated pre-existing failures observed (out of scope)

- `bun test tests/unit/engine/v3-owned-fixes.test.ts` → 2 failures
  (`create_lease` schema `additionalProperties` and `lease_pasture`), unrelated
  to land enterprises.
- `bun test tests/unit/tools/result-code-inventory.test.ts` → 1 failure listing
  pre-existing unregistered emitted codes unrelated to this findings set.
- `bun test tests/unit/v6-crop-physics.test.ts` → 2 failures (`native harvest
  units`, `spray geometry`) unrelated to this findings set.

### Changed source symbols

- `src/farmbench/engine/land-enterprises.ts`: `earlyExitClawbackCents`,
  `fieldHasLiveCrop`, `enrollLandEnterprise`, `terminateLandEnterprise`,
  `landEnterpriseClawbackPreviewCents`, `advanceLandEnterpriseNight`,
  `evaluateLandEnterpriseDuties`, `publishedLandEnterpriseBands`,
  `LandEnrollment.paymentDueDayAdvisory`.
- `src/farmbench/engine/agronomy.ts`: `cropFullyCommittedForField`, zoned tick
  croppable zone selection (`zonesWithinCroppingAcres`).
- `src/farmbench/engine/observe-alerts.ts`: `NOTICE_TOOL_BY_CODE`.
- `src/farmbench/tools/registry/land-enterprises.ts`: `enablingToolForEnrollFailure`.
- `src/farmbench/tools/registry-work-order-planting.ts`: croppable gates,
  `croppingAcresField` fan-out.
- `src/farmbench/tools/registry-work-order-harvest.ts`: enterprise-use and
  croppable gates, `croppingAcresField` fan-out.
- `src/farmbench/tools/tool-codes.ts`: registered `ACRES_EXCEED_CROPPABLE`,
  `DUPLICATE_ENROLLMENT`, `FIELD_ALREADY_ENROLLED`, `FIELD_CROP_IN_PROGRESS`.
- `lat.md/land-water.md`: updated for partial-acre gating, prorated early-exit
  clawback and advisory `paymentDueDay`.
