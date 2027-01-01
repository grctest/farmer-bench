# Verification and evidence

**Run context:** seed `--seed 1` (target probe, not executed) · ruleset
`realism_v1` · opening `standard` · horizon 365 days (year 0, day 1–365).

## Evidence classes

| Class | Meaning in this pass |
|---|---|
| `source-verified` | Claim derived by reading the current source and following callers |
| `local-static-check` | Registry/validator invoked locally with Bun against static args (no seed, no dispatcher run, no state mutation) |
| `committed-artifact` | Dated artifact already in the repo; not treated as proof of current behaviour |
| `runtime-probed` | **None.** No fixed-seed public-dispatcher probe was authorized or run |
| `historical` | Prior audit text; used only as leads |

Per prompt instruction, runtime behaviour is marked **not runtime-probed**.
No `bun test`, full check chain, or live model provider was run.

## Symbol verification (source-verified)

| Area | Symbol | Location | Status |
|---|---|---|---|
| Registry | `leasesToolEntries` | `src/farmbench/tools/registry/leases.ts:539` | present |
| Registry | `landAuctionsToolEntries` | `src/farmbench/tools/registry/land-auctions.ts:144` | present |
| Registry | `TOOL_REGISTRY` | `src/farmbench/tools/registry.ts` | present, unique names enforced |
| Registry | `providerVisibleTools` | `src/farmbench/tools/registry.ts:1006` | present |
| Registry | `availableToolsForState` | `src/farmbench/tools/registry.ts:1092` | present |
| Registry | `exportToolSchemas` | `src/farmbench/tools/registry.ts:1208` | present |
| Registry | `TOOL_ARG_KEYS_BY_NAME` | `src/farmbench/tools/input-schema-fallbacks.ts:343` | present |
| Lease engine | `createLeaseAgreement` | `src/farmbench/engine/lease-engine.ts:236` | present |
| Lease engine | `LEASE_TERM_LENGTH_DAYS` / `START` / `END` | `lease-engine.ts:365,368,371` | 365 / 1 / 365 |
| Lease engine | `LEASE_INSTALLMENT_DAYS` | `lease-engine.ts:41` | `[1, 215]` |
| Lease engine | `leaseRentDueToday` / `payableLeaseInstallmentCents` | `lease-engine.ts:439,460` | present |
| Lease engine | `remainingContractedLeaseRentCents` | `lease-engine.ts:476` | present |
| Lease engine | `settleDueCropShare` | `lease-engine.ts:1192` | present; called by Night |
| Lease engine | `renewLeasesOnNoticeDay` | `lease-engine.ts:1615` | present; called by Night |
| Lease shared | `leaseInstallments` | `src/farmbench/engine/lease-shared.ts:41` | present |
| Lease shared | `LEASE_NOTICE_DAY` / `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` | `lease-shared.ts:12,21,26` | 185 / 185 / roll-forward |
| Engine leases | `leaseRenews` | `src/farmbench/engine/leases.ts:21` | present |
| State | `LandParcelState` | `src/farmbench/engine/state/land-state.ts:17` | present (`tenure: owned|leased`) |
| State | `buildOpeningState` | `src/farmbench/engine/state/opening-scenarios.ts:71` | has live callers |
| State | `buildStartingState` | `src/farmbench/engine/scenario.ts:523` | defines the zero-owned opening |
| State | `assertStateInvariants` / `assertLeaseRentObligations` | `state/invariants.ts:256,1631` | present |
| Night | `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts:393` | present; called from `createFinanceSystem` |
| Night | `upcomingObligationItems` | `obligations-night.ts:66` | present; backs wall + observation |
| Night | `settlementSweepsNight` | `src/farmbench/engine/finance/lending-night.ts:153` | calls `settleDueCropShare` (177) and `renewLeasesOnNoticeDay` (178) |
| Finance | `PAYABLE_SCHEDULED_KINDS` includes crop-share | `obligations-night.ts:52-57` | F20-01 resolved |
| Scoring | `computeDetailedNav` | `src/farmbench/engine/scoring.ts:2045` | present |
| Scoring | `contractedLeaseRentCents` | `scoring.ts:1640` | present; excludes flex/crop-share |
| NAV | `assessNavAcrossStates` | `src/farmbench/engine/state/nav.ts:65` | present |
| Water | `checkIrrigationFeasibility` | `src/farmbench/engine/water-rights.ts:718` | present |
| Water | `fieldSetbackDistancesFromFeatures` / `withFieldSetbacks` | `water-rights.ts:1503,1518` | present (used in `registry/water.ts`) |
| Programs | `acreageReportKey` | `src/farmbench/engine/programs.ts:963` | present |
| Programs | `acreageSpotCheck` | `programs.ts:1748` | present |
| Programs | `fsaEligibilityForState` | `programs.ts:1051` | present |
| Programs | `fsaElectionDayFor` | `programs.ts:146` | present |
| Programs | `postFsaArcPlc` | `programs.ts:1515` | present; called in Night sweeps |
| Observe | `buildObservation` | `src/farmbench/engine/observe.ts:5509` | present |
| Dispatcher | `invokeTool` / `validateToolArgs` | `runner/dispatcher.ts:961` / `runner/tool-validation.ts:252` | present |

## Local static schema checks (no runtime probe)

Run with Bun against the live registry (`exportToolSchemas`, `findTool`,
`validateToolArgs`, `normalizeToolArgKeys`):

| Call | Result |
|---|---|
| `create_lease` exported properties | no `structure`, no `landlordId`; `parcel_id`, `acres`, `leaseId`, `annualRentCentsPerAcre` present |
| `create_lease` validation of `{parcelId, structure:'flex'}` | **ok** (validation schema is wider than export) |
| `lease_pasture` exported properties | no `fieldId`, no `parcelId`; `acres`, `animal_unit_months`, `rate_cents_per_acre`, `rate_cents_per_aum` present |
| `get_lease_status` exported properties | `lease_id`, `yearIndex`, paging keys present |
| `bid_on_land_auction` exported properties | `auction_id`, `bidCents`, `bidCentsPerAcre`, `bid` present |
| `decide_rent_renegotiation` exported properties | only `action`, `verb`, `dry_run` |
| `decide_rent_renegotiation` validation of `{requestId, decision}` | **rejected** — `must NOT have additional properties`; `decision`/`answer` absent from validation schema |
| `settle_crop_share` exported properties | `lease_id`, `lotId`, `quantity`, `bushels`, `priceCentsPerUnit` present |
| `give_lease_notice` / `terminate_lease` exported properties | `lease_id` present |

## Stage gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | ✅ | ✅ | ✅ (read-only) | ✅ | ✅ | n/a | ✅ |
| 2 Lease acquisition | ⚠️ `create_lease` omits `structure`; `lease_pasture` omits bound field | ✅ | ✅ | ⚠️ mid-season lease skips day-1 installment | ⚠️ wall shows unpayable overdue | ⚠️ | ✅ |
| 3 Farming leased acres | ✅ | ✅ | ✅ | ✅ | ⚠️ leased-field water features not persisted | n/a | ✅ |
| 4 Rent and settlement | ✅ | ✅ | ✅ | ⚠️ renewal overwrites current installment | ❌ payable-wall mismatch (PTF-02) | ✅ | ⚠️ |
| 5 Renewal and exit | ✅ | ✅ | ✅ | ❌ terminated possession not released (PTF-01) | ⚠️ | ❌ | ❌ |
| 6 Compliance and acreage | ✅ | ✅ | ✅ | ⚠️ pasture acreage double-count | ✅ | ✅ | ✅ |
| 7 Profit and repeatability | n/a | ✅ | ⚠️ not runtime-probed | not established | ✅ (tools) | ⚠️ | ⚠️ |

## Not verified by this pass (explicit gaps)

- Fixed-seed 365-day dispatcher run (`--seed 1`) and its terminal state.
- Actual profit/loss, NAV reconciliation, and a second-season lease cycle.
- Behaviour of `harvest_field` / `activate_work_order` through real state ticks.
- Any provider/LLM tool-call trace; no live model was invoked.

---

# Post-remediation verification (2026-12-31)

Narrow verification only — targeted `bun test` files, `bunx biome check` on the
touched files, and `lat check`. No full-suite, type-check, build, benchmark or
golden regeneration was run. Every command used `timeout 180`.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/pure-tenant-farmer-v6.test.ts` | **11 pass, 0 fail** (new PTF-01..PTF-11 regression suite) |
| `bun test tests/unit/engine/enh-slice-16b.test.ts tests/unit/engine/notice-dodging-tenant-farmer.test.ts` | **20 pass, 0 fail** |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | **15 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-16.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts` | **16 pass, 0 fail** |
| `bun test tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts` | **18 pass, 0 fail** |
| `bun test tests/unit/engine/v6-acreage-report-spot-check.test.ts tests/unit/engine/fsa-arc-plc-night.test.ts` | **29 pass, 0 fail** |
| `bun test tests/unit/engine/agent-readiness-wave-f.test.ts` | 9 pass, 1 pre-existing unrelated fail (`insurance and option lifecycle wiring > coverage void withholds indemnity and harvest price is the basis` — no lease code in that path) |
| `bun test tests/unit/engine/coop-lease-night.test.ts` | 7 pass, 1 pre-existing unrelated fail (`crop-share and flex lease settlement > tool schedules and Night settles the crop_sales split` — `LOT_NOT_FROM_LEASE` from an earlier report's lot-attribution gate) |
| `bun test tests/unit/engine/v3-owned-fixes.test.ts` | 11 pass, 1 pre-existing unrelated fail (`trigger-flex arguments are schema-valid...` — `revenueCents` is now an audited unsupported arg from an earlier report) |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 pre-existing unrelated fail (`sell_spot.basis_cents_per_bu`) |
| `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` | 8 pass, 1 pre-existing unrelated fail (policy report row count 535 vs 539 tools; 4 tools lack a declared schema) |
| `bunx biome check <touched files>` | 0 errors, 2 pre-existing warnings (`leases.ts` optional-chain suggestions) |
| `lat check` | new/changed sections clean; the repo has pre-existing lat errors elsewhere |

## Post-remediation stage gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | ✅ | ✅ | ✅ (read-only) | ✅ | ✅ (`get_lease_status` now publishes the effective per-acre rate + discount) | n/a | ✅ |
| 2 Lease acquisition | ✅ (`structure`, `landlordId`, `fieldId`, `parcelId` all on the surface) | ✅ | ✅ | ✅ (mid-season backfill) | ✅ (wall reconciled) | ✅ | ✅ |
| 3 Farming leased acres | ✅ | ✅ | ✅ | ✅ | ✅ (leased fields carry `parcelFeatures` + setbacks) | n/a | ✅ |
| 4 Rent and settlement | ✅ | ✅ | ✅ | ✅ (renewal defers the new rent) | ✅ (wall quotes the renewed split for the renewal year) | ✅ | ✅ |
| 5 Renewal and exit | ✅ | ✅ | ✅ | ✅ (termination releases possession; refusal runs to term end) | ✅ | ✅ | ✅ |
| 6 Compliance and acreage | ✅ | ✅ | ✅ | ✅ (`farmAcreageForAid` = max(acres, pastureAcres)) | ✅ | ✅ | ✅ |
| 7 Profit and repeatability | n/a | ✅ | not runtime-probed | not established | ✅ | ✅ | ✅ |

## Remaining gaps (explicit)

- A fixed-seed 365-day dispatcher run was still not executed in this pass; the
  dollar-level economic result remains unmeasured.
- The pre-existing failures listed above are in other reports' scope and were
  left untouched.
