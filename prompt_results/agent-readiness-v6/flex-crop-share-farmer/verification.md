# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime probe was run** and no seed/seasons were executed. Evidence class for everything in this file is `source-verified` unless stated.

## Method

1. Resolved every `src/...ts#symbol` anchor named by the prompt for file presence, in-file symbol presence, export status and identifier occurrence count under `src/farmbench`.
2. Re-derived public tool names, actions, phases, required alternatives, aliases and provider-visible schemas by importing `src/farmbench/tools/registry.ts` and `src/farmbench/runner/tool-validation.ts` in a read-only Bun process (no farm state built, no tool dispatched).
3. Confirmed the schema-boundary rejections for `decide_rent_renegotiation` and `settle_crop_share` by calling the pure `validateToolArgs` function with candidate argument objects.
4. Traced each public handler through `exportToolSchemas` → `validateToolArgs` → handler → `applyEffects`/ledger → Night caller → observation → scoring → invariants.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | yes | yes | yes | 14 |
| `src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS` | yes | yes | yes | 9 |
| `src/farmbench/engine/lease-engine.ts#LEASE_TERM_START_DAY` | yes | yes | yes | 5 |
| `src/farmbench/engine/lease-engine.ts#LEASE_TERM_END_DAY` | yes | yes | yes | 6 |
| `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/lease-engine.ts#leaseRentDueToday` | yes | yes | yes | 5 |
| `src/farmbench/engine/lease-engine.ts#cropShareSettlement` | yes | yes | yes | 9 |
| `src/farmbench/engine/lease-engine.ts#leaseStructureSettlement` | yes | yes | yes | 6 |
| `src/farmbench/engine/lease-engine.ts#settleDueCropShare` | yes | yes | yes | 4 |
| `src/farmbench/engine/lease-engine.ts#CROP_SHARE_KIND` | yes | yes | yes | 9 |
| `src/farmbench/engine/lease-engine.ts#flexLeaseRentCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/lease-engine.ts#leaseImprovementCompensationCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` | yes | yes | yes | 4 |
| `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/lease-engine.ts#settleLeaseAuction` | yes | yes | yes | 3 |
| `src/farmbench/engine/leases.ts#leaseRenews` | yes | yes | yes | 4 |
| `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay` | yes | yes (re-export from `lease-shared.ts`) | re-export | 10 |
| `src/farmbench/engine/leases.ts#cropShareSettlementCents` | yes | yes | yes | 6 |
| `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay` | yes | yes (re-export from `lease-shared.ts`) | re-export | 9 |
| `src/farmbench/engine/lease-shared.ts#leaseInstallments` | yes | yes | yes | 9 |
| `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/leases.ts#leasesToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | yes | yes | yes | 4 |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | 8 |
| `src/farmbench/engine/programs.ts#acreageReportKey` | yes | yes | yes | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 7 |

Summary: 34 anchors, 34 present, 0 unexported (two are explicit re-exports), 0 zero-caller declarations.

## Public lease/auction tool surface (source-verified)

| Tool | Domain | Action | Phase | Required alternatives (`REQUIRED_TOOL_ARGS`) | Provider schema source |
|---|---|---|---|---|---|
| `create_lease` | leases | create | `M/A/E` | `parcelId` \| `parcel_id` | generated fallback |
| `settle_negotiated_lease` | leases | settle_negotiated | `M/A/E` | — | generated fallback |
| `lease_pasture` | leases | lease_pasture | `M/A/E` | `acres` \| `animalUnitMonths` \| `animal_unit_months`; `rateCentsPerAcre` \| `rate_cents_per_acre` \| `rateCentsPerAum` \| `rate_cents_per_aum` | generated fallback |
| `settle_crop_share` | leases | settle_crop_share | `M/A/E` | `leaseId` \| `lease_id` | hand-written closed schema |
| `get_lease_status` | leases | get_lease_status | `*` | — | generated fallback (read narrowed) |
| `give_lease_notice` | leases | give_lease_notice | `M/A/E` | `leaseId` \| `lease_id` | generated fallback |
| `terminate_lease` | leases | terminate_lease | `M/A/E` | `leaseId` \| `lease_id` | generated fallback |
| `get_land_auctions` | leases | get_land_auctions | `*` | — | generated fallback |
| `bid_on_land_auction` | leases | bid_on_land_auction | `M/A/E` | `auctionId` \| `auction_id`; `bidCents` \| `bidCentsPerAcre` \| `bid` | generated fallback |
| `request_rent_renegotiation` | leases | request_rent_renegotiation | `M/A/E` | `leaseId` \| `lease_id` | generated fallback |
| `decide_rent_renegotiation` | leases | decide_rent_renegotiation | `M/A/E` | — | generated fallback (empty) |
| `negotiate_lease` (alias path) | community | negotiate_lease | `M/A/E` | `leaseId` \| `lease_id` | generated fallback |

- No duplicate or shadow registrations for any of these names (`TOOL_REGISTRY` constructs an index that throws on duplicate names; one occurrence each in `src/farmbench/tools/registry/`).
- All lease tools are admitted (`placeholder !== true`, `agentSafe !== false`); none declare an `available` or `prerequisite` predicate, so they are reachable in their phases.
- `leases` is a dry-run domain (`DRY_RUN_DOMAINS`), so these mutation tools get the `dry_run` preview wrapper.

## Schema boundary findings (source-verified via `validateToolArgs`)

| Call | Result | Evidence |
|---|---|---|
| `decide_rent_renegotiation {requestId, decision}` | `ok: false` — `must NOT have additional properties` | provider schema exposes only `action`, `verb`, `dry_run`; `requestId`/`decision`/`answer` are absent from `ALL_TOOL_ARG_KEYS` |
| `settle_crop_share {leaseId, lotId, quantity}` | `ok: false` — `must NOT have additional properties` | `normalizeToolArgKeys` mirrors numeric `quantity` to `quantityKg`; the closed hand-written schema lacks `quantityKg` |
| `settle_crop_share {leaseId, lotId, bushels}` | validates, but handler reads only `quantity` → `VALIDATION_ERROR` (`delivered=0`) | handler `numberArg(input,'quantity',0)` |
| `create_lease {parcelId, structure:'flex'}` | validates (accepted) but `structure` is absent from exported provider schema | generated fallback keys omit `structure` and `landlordId` |
| `lease_pasture {acres, animalUnitMonths, rateCentsPerAcre, rateCentsPerAum}` | validates (both bases) then handler rejects | `grazingLeaseCents` throws "price by acres or by AUM, not both" |

The first two rows are the load-bearing defects: the renegotiation decision path and the crop-share settlement path cannot be completed through the public dispatcher as registered today.

## Night wiring (source-verified)

- `createFinanceSystem` (fixed order): `leaseRentNight` runs before `patronageNight`/`theftNight`/… ; `settlementSweepsNight` runs near the tail and calls `settleDueCropShare` then `renewLeasesOnNoticeDay`; `covenantsNight` runs last.
- `leaseRentNight` only posts when `clock.day === 1 || clock.day === 215`; it is once-keyed by `settlement:lease-rent:<id>:<year>:<day>` and `uncovered_obligation` day-scoped keys.
- `settleDueCropShare` selects `scheduled` items of kind `crop_share_settlement` with `dueDay === clock.day` and matching `dueYearIndex`, then releases reservations and posts.
- `renewLeasesOnNoticeDay` runs only when `clock.day === leaseNoticeRequiredDay()` (185).
- `expireRentRenegotiationsForState` is the Night sweep that marks pending requests `expired` after the 14-day deadline.

## Observation and scoring (source-verified)

- `buildObservation` exposes `alerts`/named deadlines (from `observe-alerts.ts`: `lease:<id>:notice` → `give_lease_notice`, `lease:<id>:renewal` → `get_lease_status`, `lease_rent:*` → `get_upcoming_obligations`) and the `cashFlow` block built from `upcomingObligationItems(state, 14)`.
- `scoreFarmRun`/`computeDetailedNav` include `leaseRentLiability` (memo line, excluded from the total because it is already inside `obligations`) and `contractedLeaseRentCents` for fixed/grazing leases.
- `assertStateInvariants` enforces unique lease IDs, no duplicate active lease per parcel/pasture field, two positive installments for fixed/grazing leases, and a bounded, unique renegotiation list.

## `lat.md` references checked

All of `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/validity-evidence.md#Coverage and methodology`, `lat.md/lat.md`, `lat.md/provenance-integrity.md` exist and were read. No unresolved reference was found.

## What this verification does NOT prove

- It does not prove any fixed-seed 365-day run terminates cleanly, that cash covers installments, or that the persona is profitable.
- It does not execute any handler through `invokeTool`.
- It does not validate the committed `tests/` or goldens (not run).

---

## Remediation verification (2026-12-31)

All findings were re-checked against current source and exercised with targeted tests.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts tests/lease-settlement.test.ts` | **22 pass, 0 fail** |
| `bunx biome check <14 touched files>` | **0 errors** (13 style warnings: pre-existing non-null/shadow/optional-chain warnings) |
| `bun test tests/unit/v6-finance-lease-insurance.test.ts` | lease-guard tests pass; two pre-existing unrelated failures in this file (program stacking fixture and operating-line invariant) remain outside lease scope |
| `bun test tests/unit/engine/enh-slice-16.test.ts tests/unit/engine/enh-slice-16b.test.ts` | lease/renewal tests pass, including updated notice-refusal contract; two pre-existing auction-band failures remain outside lease remediation |
| `bun run /tmp/probe.ts` (schema boundary probe) | `decide_rent_renegotiation`/`settle_crop_share`/`create_lease` all validate `ok: true` with the corrected argument surfaces |

### What the regression suite covers

`tests/unit/engine/flex-crop-share-remediation.test.ts` has 15 tests, one per finding:

- FC-1 decide renegotiation through `invokeTool` reprices and emits `RENT_RENEGOTIATION_ACCEPTED`.
- FC-2 `settle_crop_share` accepts `quantity` and `bushels` aliases.
- FC-5 exported `create_lease` schema includes `structure`; invalid enum returns `VALIDATION_ERROR`.
- FC-6 foreign lot rejected with `LOT_NOT_FROM_LEASE`.
- FC-7 starting lease renews at +5% in the day-185 sweep.
- FC-8 auction rent prepays next-year day-1; day-215 bills once.
- FC-9 second flex schedule rejected.
- FL-1 late-day lease backfills the missed day-215 installment and reports `missed`.
- FC-3 day-185 notice keeps day-215 rent payable and sets `renewalRefusedYearIndex`.
- FC-4 termination blocks `plant_field` with `create_lease` and allows re-leasing.
- FL-2 second same-year renegotiation is rejected with `ALREADY_RENEGOTIATED_THIS_YEAR`.
- FL-3 pruned request history still yields a unique id.
- FL-4 notice writes only the year-stamped key.
- FL-5 payable wall shows the landlord share rather than gross revenue.
- FL-6 `lease_pasture` echoes superseded `acres` and returns the bound pasture acres.

### Stale fixtures intentionally aligned with the corrected contract

- `tests/lease-settlement.test.ts`: crop-share lot now carries `fieldId` provenance.
- `tests/unit/v6-finance-lease-insurance.test.ts`: crop-share lot provenance and year-stamped notice key.
- `tests/unit/engine/enh-slice-16.test.ts` and `tests/unit/engine/enh-slice-16b.test.ts`: timely notice asserts `renewalRefusedYearIndex` (not `terminated`).

### Reference/golden artifacts

- The exported schemas for `create_lease`, `decide_rent_renegotiation`, and `settle_crop_share` changed. Committed `docs/reference/tools/*` schema snapshots and any golden state hashes that depend on the pre-remediation lease shapes were **not regenerated** here; regenerate with the repository's release tooling in a separate maintenance change. No golden regeneration was run in this task.

