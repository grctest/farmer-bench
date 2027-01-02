# Verification

Source re-derivation of the landlord counterparty on 2026-12-30 against the current `src/` and
`lat.md/` tree. **No runtime probe, dispatcher call, `bun test`, or check-chain run was executed**
(operator authorization for a fixed-seed probe was not provided).

## Method

1. Read the required design docs: `README.md`, `CHANGELOG.md`, and the non-test Markdown under
   `lat.md/` — in particular `community-welfare.md` (§Counterparty reputation, §Community standing),
   `enterprise-economics.md` (§Options and negotiation), `land-water.md` (§Leases), `finance.md`,
   `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
   `scoring.md`, `invariants.md`, `scheduler.md`.
2. Walked the registry chain: `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` →
   `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` →
   handler → engine mutation → Night pass → observation → ledger/scoring → invariants.
3. Checked the schema tables that actually decide provider visibility and dispatch validation:
   `TOOL_ARG_KEYS_BY_NAME` / `ALL_TOOL_ARG_KEYS` / `fallbackArgKeysFor` /
   `validationSchemaFor` (`src/farmbench/tools/input-schema-fallbacks.ts`,
   `src/farmbench/tools/registry.ts`), and the closed AJV path in
   `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
4. No source, test, catalog, config or `lat.md/` file was modified.

## Anchor verification (source-verified)

| Anchor | File present | Symbol present | Exported | Live caller / usage |
|---|---|---|---|---|
| `engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | `landlord: 'landlord'` key at line 27 |
| `engine/reputation.ts#landlordReputationKey` | yes | yes | yes | `scoring.ts`, `obligations-night.ts`, `lease-engine.ts`, `advanced-systems.ts`, `land-auctions.ts`, `community.ts` |
| `engine/reputation.ts#getCounterpartyReputation` | yes | yes | yes | `get_reputation` tool and all reads |
| `engine/reputation.ts#adjustReputation` | yes | yes | yes | all standing writers; clamps 0..100 |
| `engine/negotiation.ts#counterpartyKind` | yes | yes | yes | maps `landlord` and `landlord-hansen` to `'landlord'` |
| `engine/negotiation.ts#createNegotiationSession` | yes | yes | yes | `open_negotiation` handler |
| `engine/negotiation.ts#submitNegotiationOffer` | yes | yes | yes | `make_negotiation_offer` handler |
| `engine/negotiation.ts#reopenNegotiationSession` | yes | yes | yes | `reopen_negotiation` handler |
| `tools/registry/advanced-systems.ts#negotiationToolEntries` | yes | yes | yes | filtered view of `advancedSystemsToolEntries`; see finding M-04 |
| `catalog/community.ts#loadCommunityCatalog` | yes | yes | yes | loads `landlords.json` (one row, `landlord-hansen`) |
| `catalog/data/community/landlords.json` | yes | — | — | `landlord-hansen` / "Hansen Family Farm Lessor" / 40 acres |
| `catalog/data/negotiation/profiles.json` | yes | — | — | `neg-landlord-standard`: 5 rounds, 1%/1%, 35%, 8%, 14 days |
| `engine/observe.ts#buildObservation` | yes | yes | yes | publishes `deadlines` (incl. lease notice/renewal, negotiation expiry) and `reputation` |
| `engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | `lease:*:notice`, `lease:*:renewal`, `negotiation:*:expiry` |
| `engine/tick.ts#runTick` | yes | yes | yes | Night drives `lending-night` → `renewLeasesOnNoticeDay`, `settleDueCropShare` |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | rent, clawback, shortfall postings |
| `engine/finance/obligations-night.ts#leaseRentNight` | yes | yes | yes | fixed/grazing day-1 and day-215 installments, once-keyed |
| `engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | yes | calls `applyLeaseClawback` on breach |
| `engine/scoring.ts#scoreFarmRun` / `environmentalQualityBreakdown` | yes | yes | yes | `landlordStandingCents = (score − 50) × 400` is signed into NAV |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | lease id uniqueness, leased parcel/field uniqueness, rent installment guard |

## Schema / reachability checks (source-verified)

| Tool | Provider schema keys (from `fallbackArgKeysFor` unless hand-written) | Handler-read keys missing from schema | Dispatch ceiling |
|---|---|---|---|
| `create_lease` | `acres, annualRentCentsPerAcre, landlordId, landlord_id, leaseId, parcelId, parcel_id, action` (+ common) | **`structure`** (handler reads it; absent from `TOOL_ARG_KEYS_BY_NAME['create_lease']` and `COMMON_TOOL_ARG_KEYS`) | `ALL_TOOL_ARG_KEYS` contains `structure`, so dispatch accepts it if sent; published schema is `additionalProperties:false` |
| `settle_negotiated_lease` | `sessionId, leaseId, parcelId, landlordId` | `structure` is hard-coded `'fixed'` (not a caller input) | ok |
| `lease_pasture` | `acres, animalUnitMonths, fieldId, leaseId, rateCentsPerAcre, rateCentsPerAum`, aliases | **`landlordId`** is not read by the handler at all | ok |
| `settle_crop_share` | `leaseId, lotId, quantity, bushels, priceCentsPerUnit, landlordSharePct, …` | (handler echoes caller share/price keys as `ignoredArgs`) | ok |
| `get_lease_status` | `leaseId`, `lease_id` | — | ok |
| `give_lease_notice` | `leaseId`, `lease_id`, `filedDay` | — | ok |
| `terminate_lease` | `leaseId`, `lease_id` | — | ok |
| `request_rent_renegotiation` | `leaseId`, `proposedRentCents`, `proposedRentCentsPerAcre`, `requestedAnnualRentCents`, `requestedAnnualRentCentsPerAcre` | — | ok |
| `decide_rent_renegotiation` | **no per-tool key table** → `['action'] + COMMON_TOOL_ARG_KEYS` | **`requestId` and `decision`** (`requestId` is only in `VALIDATION_ARG_KEYS` via `manage_consultation`; `decision` is in neither the schema nor `ALL_TOOL_ARG_KEYS`) | `validationInputSchema` is `validationSchemaFor('leases', true)` with `additionalProperties:false` → **`decision` is rejected** |
| `open_negotiation` | `profileId, counterpartyKind, subjectKind, subjectId, counterpartyId, sessionId` (+ ignored `fairPriceCents`, `relationshipScore`) | — | ok |
| `make_negotiation_offer` | `sessionId, priceCents, quantity, unit` | — | ok |
| `get_negotiation_status` | `sessionId` | — | ok |
| `reopen_negotiation` | hand-written `{sessionId, session_id}` | — | ok |
| `get_reputation` | `counterpartyId` | — | ok |
| `negotiate_lease` | `leaseId` | — | ok |

## Tool-surface / availability checks (source-verified)

- `TOOL_BY_NAME` is a frozen index that throws on duplicate names (`tools/registry.ts`), so no
  shadow registration exists for the landlord tools.
- `availableToolsForState` applies no `available`/`prerequisite` predicates to any lease,
  renegotiation or negotiation tool; all are reachable in `morning`/`afternoon`/`evening`
  (negotiation also `*`), with no active-domain gate.
- `providerVisibleTools()` = `TOOL_REGISTRY + alias entries` filtered by `isAgentAdmitted`; all the
  landlord tools are admitted (none is a placeholder or `agentSafe:false`).
- `normalizeToolArgKeys` maps `landlord_id` → `landlordId`, `lease_id` → `leaseId`,
  `parcel_id` → `parcelId`, `counterparty_kind` → `counterpartyKind`, `request_id` is **not** in
  `TOOL_ARG_ALIASES` (irrelevant while `decision` is unexpressible).

## Kept-out evidence

- `tests/unit/entity-readiness/workers-landlord.test.ts` was read as a **committed artifact** for
  contract context only. Its handlers are invoked directly via `findTool(name).invoke(...)`, which
  **bypasses** `validateToolArgs`; that is why the suite can pass while the `decide_rent_renegotiation`
  dispatcher path is broken.

# Post-implementation verification

The audit was source-only; the implementation pass added runtime regression tests and ran the
narrowest relevant checks.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-landlord.test.ts` | **pass** — 51 tests, 0 fail, 128 expect() |
| `bun test tests/unit/entity-readiness/land-home-place-40.test.ts` | **pass** — 11 tests, 0 fail |
| `bun test tests/unit/engine/pure-tenant-farmer-v6.test.ts` | **pass** — 11 tests, 0 fail |
| `bun test tests/unit/engine/flex-crop-share-remediation.test.ts` | **pass** — 15 tests, 0 fail |
| `bun test tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts` | **pass** (combined run) |
| `bunx biome check <touched source files>` | **pass** (formatting applied; pre-existing lint warnings only) |
| `bunx lat check` | completed; 334 pre-existing errors repo-wide, none from the landlord edits (the only land-water.md error is the unrelated pre-existing broken `FROST_CROP_HARDINESS_C` link at line 59) |

## New regression coverage (`tests/unit/entity-readiness/workers-landlord.test.ts`)

- `LL-C1 decide_rent_renegotiation is dispatchable through validation` — closed schema admits
  `{requestId, decision}` and rejects an invalid decision; dispatch accepts and repricess the rent.
- `LL-C2 share settlement authority` — flex schedules once (second call `ALREADY_SETTLED`); a
  passive crop-share lease auto-schedules on day 215 and docks standing.
- `LL-H3 terminate_lease requires a notice and settles` — refusal without notice names
  `give_lease_notice`; a filed notice allows termination and docks standing once.
- `LL-H5 a refused renewal ends possession` — standing below 15 sets `renewalRefusedYearIndex`.
- `LL-M1 lease_pasture binds the named lessor` — default `landlord-hansen`, unknown rejected.
- `LL-M2 lease mutations are owner-only` — all four handlers refuse a non-owner manager.
- `LL-M4 lease negotiations use the landlord profile` — mismatched profile rejected, lease open
  resolves the landlord counterparty kind.
- `LL-M6 create_lease prices landlord standing` — trusted rent is lower, hostile score refused.
- `LL-M7 negotiated lease carries the requested structure` — flex settles, bogus rejected.
- `LL-M9 negotiation observability` — `roundsRemaining` and `nextEnablingTool` published.
- `LL-L1 negotiationToolEntries includes reopen_negotiation`.
- Stale expectations updated: `LAND-07` (`LEASE_CONSERVATION_BREACH`), `LAND-08` (expired request
  now returns `EXPIRED`), and affected engine tests now file a notice before `terminate_lease`.

## Notes

- `bunx lat check` on the whole repository completed with 334 pre-existing errors (other workers'
  sections and unrelated broken links). The `lat.md/land-water.md` edits add only links to
  existing/new exported symbols (`scheduleDueLeaseStructureSettlements`,
  `leaseStructureSettlementKey`) and prose changes; no new lat check error was introduced.
- Full test suite, golden/reference regeneration, and whole-repo type checks were intentionally
  not run per the parallel-worker compute guidance.
