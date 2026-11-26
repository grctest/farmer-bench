# Stage 2 — Housing and siting (best and worst)

The catalog declares a `yard` for the dog, but the buy path only offers `confined|range` housing and an optional `housingId`; there is no housing-cap entry for the species, and the missing entry resolves to a permissive 100-head default rather than a crash.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | `buy_livestock` admits `housing` (`confined|range`) and `housingId`; no yard-specific tool/action. | [S] |
| Reachable | A `housingId` may be supplied; omitting it is accepted; `housingStruct === undefined` skips the structure capacity check. | [S] |
| Executed | `checkHousingCapacity` runs only when a structure exists (`registry-livestock-sales.ts:1167-1184`); otherwise the species fallback cap applies. | [S] |
| Effective | `housing`/`housingId` persist on the herd; `herdWelfare` reads `herd.shelterKind` and housing kind, not a dog yard. | [S] |
| Observable + recoverable | `get_herd_status` reports housing occupancy and bunk/trough adequacy; capacity rejection codes are specific. | [S] |
| Settled + durable | No direct cash settlement for a yard; structure registration is separate. | [S] |
| Repeatable + economical | Safe but permissive; no siting choice changes the dog's predation effect. | [S] |

## Full trace

- **Public tool / action + exact schema.** `buy_livestock` `{speciesId:'guardian_dog', head, housing:'confined'|'range', housingId?}`; fallback schema keys include `housing`, `herdId`, `herdId` aliases; no dedicated yard/siting tool exists.
- **Registration / availability predicate.** `housingToolEntries` manages facilities; `buy_livestock` uses an optional `housingId` resolved from state (`registry-livestock-sales.ts:1160-1166`).
- **Handler.** `buyLivestock` housing validation at `:1142-1155`; structure capacity check at `:1167-1184`; fallback `cap = HERD_CAPACITY_CAPS[speciesId] ?? 100` at `:1156`, enforced at `:1185-1191`.
- **Engine mutation.** `housing` stored on new herd at `:1312`; `housingId` stored when present at `:1313`.
- **Scheduler / Night caller.** `advanceHerdForTick` reads density against `HERD_HOUSING_CAPS[herd.speciesId] ?? 100` (`liveStock-tick.ts:747`) → dog density uses 100-head denominator; `herdWelfare` uses the same fallback (`livestock-welfare.ts:93-102`).
- **Persisted state + invariants.** `HerdState.housing`, `housingId`, `shelterKind`. `assertHousingInvariants` validates structures; no dog-specific siting invariant exists. Missing cap is handled safely (no crash) but as an effectively unlimited cap relative to 4.
- **Observation / alert.** Thermal/shelter notices at `livestock-tick.ts:211-229`; `get_herd_status` housing info.
- **Ledger / NAV settlement.** Structure costs settle through `housingToolEntries`; dog purchase is a separate `livestock` debit. No yard cost is charged by the dog path.
- **Exact source symbols.** `catalog/data/animals/animals.json:134` (`"housing":"yard"`); `registry-livestock-sales.ts:1142,1156,1167,1312`; `livestock-constants.ts:7-15` (no guardian_dog); `livestock-tick.ts:747-750`; `livestock-welfare.ts:88-113`; `housing.ts#checkHousingCapacity`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-02 (4-dog cap unenforced), GD-07 (no yard/shelter model). See `findings-and-fixes.md`.
