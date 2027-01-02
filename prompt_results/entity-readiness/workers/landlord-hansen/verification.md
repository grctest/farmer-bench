# Verification

Source-first re-verification on **2026-12-30** against the current `src/` and `lat.md/`
tree. **No runtime probe was run** (`bun test`, the full check chain and a live provider
were not executed). All statements below are `source-verified` unless marked
`committed-artifact`.

## Fixed persona parameters used for evidence

| Parameter | Value |
|---|---|
| Seed | `landlord-hansen-entity-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days (1,460 ticks) |
| Entity | `landlord-hansen` (named lessor, 40 acres, `home_place_40`) |

## Anchor verification

Each symbol was located in the current tree and its callers traced.

| Anchor | File present | Symbol present | Occurrences in `src/**/*.ts` | Class |
|---|---|---|---|---|
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | 155 | `source-verified` |
| `src/farmbench/engine/reputation.ts#reputationBand` | yes | yes | 17 | `source-verified` |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | 16 | `source-verified` |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | 12 | `source-verified` |
| `src/farmbench/engine/reputation.ts#adjustReputation` | yes | yes | 53 | `source-verified` |
| `src/farmbench/engine/reputation.ts#landlordReputationKey` | yes | yes | 15 | `source-verified` |
| `src/farmbench/engine/reputation.ts#recordCommunityReputation` | yes | yes | (writer; reads `neighbour:<id>`) | `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 41 | `source-verified` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 8 | `source-verified` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 26 | `source-verified` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 30 | `source-verified` |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | 9 | `source-verified` (context anchor) |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | 3 | `source-verified` (context anchor) |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | 8 | `source-verified` (context anchor) |

## Source files cited

- `src/farmbench/catalog/data/community/landlords.json` — present (1 row: `landlord-hansen`)
- `src/farmbench/catalog/data/community/neighbours.json` — present (`neighbour-hansen` is a separate record)
- `src/farmbench/catalog/schemas.ts` — `landlords` schema (`id`, `name`, `acres` only)
- `src/farmbench/catalog/community.ts` — loads/validates `landlords.json`
- `src/farmbench/engine/lease-shared.ts` — `NAMED_LANDLORD_ID = 'landlord-hansen'`, `landlordStandingDelta`
- `src/farmbench/engine/scenario.ts` — `buildStartingState` binding + reputation seed
- `src/farmbench/engine/reputation.ts` — reputation graph
- `src/farmbench/engine/negotiation.ts` — `counterpartyKind` → `landlord`
- `src/farmbench/engine/lease-engine.ts` — `leaseRentMultiplier`, `leaseRenewalTerms`,
  `renewLeasesOnNoticeDay`, `renegotiateLeaseRent`, `decideRentRenegotiationForState`,
  `expireRentRenegotiationsForState`, `createLeaseAgreement`, `leaseIdentityConflict`
- `src/farmbench/engine/finance/obligations-night.ts` — `leaseRentNight`
- `src/farmbench/engine/finance/lending-night.ts` — `settlementSweepsNight` → `renewLeasesOnNoticeDay`
- `src/farmbench/engine/finance-system.ts` — Night composer order
- `src/farmbench/engine/scoring.ts` — `environmentalQualityBreakdown` (`landlordStandingCents`)
- `src/farmbench/engine/observe-views.ts` — observation `reputation` projection
- `src/farmbench/engine/observe-alerts.ts` — `namedDeadlines` lease rows
- `src/farmbench/engine/state/invariants.ts` — `assertLeaseRentObligations`
- `src/farmbench/engine/state/invariants-community.ts` — `assertReputation`
- `src/farmbench/engine/state/invariants-standing-reload.ts` — standing reload round-trip
- `src/farmbench/tools/registry/leases.ts` — `create_lease`, `settle_negotiated_lease`,
  `get_lease_status`, `give_lease_notice`, `terminate_lease`, `lease_pasture`
- `src/farmbench/tools/registry/land-auctions.ts` — `request_rent_renegotiation`,
  `decide_rent_renegotiation`
- `src/farmbench/tools/registry/community.ts` — `get_reputation`, `negotiate_lease`
- `src/farmbench/tools/registry/advanced-systems.ts` — `open_negotiation`
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `availableToolsForState`,
  `validationSchemaFor`, `validationInputSchema`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — argument key tables
- `src/farmbench/runner/tool-validation.ts` — `validateToolArgs`

## lat.md references read

All non-test Markdown directly under `lat.md/` was read, including: `community-welfare.md`,
`land-water.md`, `marketing-channels.md`, `compliance-trade.md`, `finance-night.md`,
`scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
`invariants.md`, `engine-support.md`, `state-model.md`, `core-primitives.md`,
`architecture.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and
`lat.md/.cache/**` were excluded.

## Evidence matrix (overall)

| Check | Result | Class |
|---|---|---|
| `landlord-hansen` catalog row exists (40 ac) | yes | `source-verified` |
| Opening lease carries `landlordId: landlord-hansen` | yes | `source-verified` |
| Reputation key seeded + persisted | yes (score 50) | `source-verified` |
| `reputationBand` / price / terms multipliers correct | yes | `source-verified` |
| Standing prices renewal rent | yes (but opening lease skipped) | `source-verified` |
| Standing prices renegotiation | yes (decision tool unreachable) | `source-verified` |
| Standing prices NAV | yes (`400 c/point`) | `source-verified` |
| Standing prices new lease | no | `source-verified` |
| `landlordReputationKey(lease)` → `landlord-hansen` | yes | `source-verified` |
| Observation exposes standing band | yes (`observation.reputation[]`) | `source-verified` |
| Observation exposes next enabling tool for the lessor | no | `source-verified` |
| Night sweep wires rent + renewal | yes (`settlementSweepsNight`, `leaseRentNight`) | `source-verified` |
| Invariants guard reputation bounds | yes (`assertReputation`) | `source-verified` |
| Runtime dispatcher behaviour | **not probed** | — |
| 365-day fixed-seed profit | **not probed** | — |

## Committed artifacts consulted (dated evidence only)

- `tests/unit/entity-readiness/workers-landlord.test.ts` — `LAND-01` (named lessor
  reachability), `LAND-02` (`landlordReputationKey` + NAV bucket = 14,000c at +35 standing),
  `LAND-06` (`adjustReputation(...)` expectations). **Not run** in this pass; the file is
  not dispositive for current runtime behaviour.

## Not verified

- No fixed-seed public-dispatcher probe (operator authorisation was not given).
- No 365-day run, no provider, no `bun test`, no full check chain.
- No second-season runtime persistence check (source: state survives tick/phase/year and
  `assertStandingReloadRoundTrip` pins reload — `source-verified`, not `runtime-probed`).


---

## Post-implementation verification (2026-01-02)

All commands run against the current working tree from `/workspace/farmer-bench`.
Targeted only (no full suite, no whole-repo type check, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-landlord-hansen.test.ts` | pass — 26 tests, 0 fail (63 expect() calls) |
| `bun test tests/unit/entity-readiness/workers-landlord-hansen.test.ts tests/unit/entity-readiness/workers-landlord.test.ts` | pass — 78 tests, 0 fail |
| `bun test tests/lease-settlement.test.ts` | pass — 7 tests, 0 fail |
| `bunx biome check src/farmbench/engine/lease-engine.ts` | pass — 0 errors, 1 pre-existing warning |
| `bunx biome check src/farmbench/engine/reputation.ts src/farmbench/engine/scoring.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/leases.ts src/farmbench/tools/registry/community.ts tests/unit/entity-readiness/workers-landlord-hansen.test.ts` | 0 errors on changed regions; 1 pre-existing format error in `community.ts` (coopTickets block, untouched by this pass) |
| `bun test tests/standing-pricing.test.ts` | 1 pre-existing unrelated failure (`T03-04 lender reputation terms ... expected 5001644, received 5001164`); not caused by these files. |

### New regression suite

`tests/unit/entity-readiness/workers-landlord-hansen.test.ts` — 26 tests covering every
LHS finding (LHS-C1, H1–H5, M1–M7, L1–L4), including dispatch through
`validateToolArgs` + `findTool(...).invoke` for `decide_rent_renegotiation`, day-185
renewal of `home_place_40`, refused-renewal ground release, multi-lessor NAV, the
`get_lease_status` + observation standing disclosure, and the `negotiate_lease` alias.

### What is intentionally not covered

- A fixed-seed 365-day dispatcher run was not executed (environment-limited per the
  orchestrator instructions: no long-running sweeps).
