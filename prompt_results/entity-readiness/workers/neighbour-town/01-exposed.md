# Identity and catalog

Stakeholder: `neighbour-town` (Milltown, `kind: town`, 2.5 km south, `standing: 50`, `sensitive_crop: false`, `water_body: false`).

Audit parameters (fixed for this report, source-only):
- Seed: `workers-18-neighbour-town`
- Ruleset: canonical `standard`
- Opening scenario: `buildStartingState(catalog)`
- Horizon: 365 days / 1,460 phases (M/A/E/N)
- Evidence classes: `source-verified`; no runtime probe executed.

## Scope

The stakeholder is `neighbour-town` (neighbour town (Milltown), town). Verify the catalog record or reputation key exists with a town 2.5 km south and a `DONATION_COUNTERPARTY_KINDS` member, that `COUNTERPARTY`/`recordCommunityReputation` or the neighbour catalog exposes `neighbour-town`, and that its state is persisted rather than a hard-coded display name.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Catalog record | `neighbour-town` exists | `src/farmbench/catalog/data/community/neighbours.json:51-60` | `source-verified` |
| Geometry | `distance_km: 2.5`, `bearing: "south"` | `neighbours.json:55-56` | `source-verified` |
| Flags | `sensitive_crop:false`, `water_body:false`, `kind:"town"` | `neighbours.json:53,57-58` | `source-verified` |
| Donation allow-list | `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` | `src/farmbench/engine/community.ts:96-99` | `source-verified` |
| Donation classifier | `counterpartyKindForNeighbour` → `'community'` for town | `community.ts:115-121` | `source-verified` |
| Town reach | `TOWN_DONATION_MAX_DISTANCE_KM = 5` (2.5 ≤ 5) | `community.ts:106` | `source-verified` |
| Reputation exposure | `recordCommunityReputation` writes `neighbour:<id>` | `src/farmbench/engine/reputation.ts:444-454` | `source-verified` |
| Seeded reputations | `neighbour:neighbour-town` seeded at open | `src/farmbench/engine/scenario.ts:807-812` | `source-verified` |
| Counterparty enum | `COUNTERPARTY` has no neighbour key | `reputation.ts:16-40` | `source-verified` |
| Persisted state | `NeighbourState` in `state.neighbours`; name read from catalog | `src/farmbench/engine/state/community-state.ts:15-34` | `source-verified` |
| Invariant | `assertNeighbours` requires integer standing 0..100 | `src/farmbench/engine/state/invariants-community.ts:32-59` | `source-verified` |
| Registration | single `get_community` (order 84, phase `*`, domain `community`) | `src/farmbench/tools/registry/community.ts:497-511` | `source-verified` |
| Registration | single `get_reputation` (order 83, phase `*`) | `registry/community.ts:428-495` | `source-verified` |
| Phase | `donate` is `M/A/E` (order 87) | `registry/community.ts:1415-1419` | `source-verified` |

## Trace

- **Public tool:** `get_community` (`tools/registry/community.ts:497`) and `get_reputation` (`:428`); the neighbour catalog is loaded into `FarmState.neighbours`, so the town is present with zero tool calls.
- **Registry:** `TOOL_BY_NAME` throws on duplicate registration (`tools/registry.ts` construction), so `get_community` has exactly one entry; `providerVisibleTools()` keeps it (not `placeholder`, not `agentSafe:false`).
- **Availability predicate:** domain `community` is not gated by `activeDomains`; phase `*` means present in every phase window.
- **Handler:** `get_community` returns `communityReport(state)` which maps every `state.neighbours` row with `id`, `name`, `kind`, `standing`, `pricedStanding`, `donatedPoints`, `band`, `complaints`, `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody` and the published `donationRules` (`community.ts:457-545`).
- **Engine mutation:** none for reads; `adjustNeighbourStanding` (`community.ts:553`) + `recordCommunityReputation` (`reputation.ts:444`) own writes.
- **Scheduler/Night caller:** `lifecycle-night.ts#communityComplaintsNight` applies complaint events and resets the donation intake; it does not rebuild neighbours (they persist unchanged).
- **Persisted state / invariants:** `state.neighbours[].standing`, `complaints`, `lastInteraction*`; `assertNeighbours` enforces `0..100` integer and unique ids; `state.reputation.counterparties['neighbour:neighbour-town']` is seeded by `scenario.ts`.
- **Observation/alert:** `buildObservation` projects `neighbours[]` in `observe-views.ts:3116-3151` and `communityObservationBlock` (`community.ts:1520`) into the environmental quality seam.
- **Ledger/NAV:** neighbour standing is not an asset; `scoring.ts#environmentalQualityBreakdown` prices `(pricedStanding - 50) * 400` cents (`STANDING_CENTS_PER_POINT = 400`) with donated points neutralised.
- **Exact symbols:** `TOWN_DONATION_MAX_DISTANCE_KM`, `DONATION_COUNTERPARTY_KINDS`, `counterpartyKindForNeighbour`, `communityReport`, `adjustNeighbourStanding`, `recordCommunityReputation`, `communityStandingBand`, `communityStandingMultiplier`, `communityTermsMultiplier`.

## Status

- Exposed: **pass**
- Evidence class: `source-verified`
- Runtime probe: not performed
- Notes: the town is a real catalog id and a real `DONATION_COUNTERPARTY_KINDS` member; it is not reachable through `COUNTERPARTY` (no neighbour key there) — discovery requires the `neighbour:` prefix or the catalog, which is what `get_reputation`/`communityReport` do.
