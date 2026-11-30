# Stage 1 — Identity, role and reachability

## Claim under audit

Does `loadCommunityCatalog` load `neighbour-foodbank` (kind `food_bank`, 3.1 km south, standing 50) uniquely, expose it via `get_community` and the donation tools, and keep it out of sale channels?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/neighbours.json` | source-verified | `neighbour-foodbank`: `kind:'food_bank'`, `distance_km:3.1`, `bearing:'south'`, `standing:50` — exactly one entry |
| `engine/community.ts#findNeighbour:222-227` | source-verified | resolves by exact id; unique in catalog |
| `tools/registry/community.ts#communityToolEntries` (`get_community` `:357-368`; `donate` `:1200+`) | source-verified | both entries registered; provider-visible |
| `engine/community.ts#counterpartyKindForNeighbour:100-106`, `#DONATION_COUNTERPARTY_KINDS:88-91` | source-verified | `food_bank` → `food_bank` class, not buyer/co-op |
| `tools/registry/community.ts#trade_with_neighbour:720-760` | source-verified | no kind gate — sale route reachable (FB-01/NB-01) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_community`, `donate` | single entries in `communityToolEntries` | read-only report / state transition | n/a | catalog + `FoodBankIntakeState` | `communityReport` | neutralized in NAV | `community.ts#communityToolEntries` | source-verified |
| Reachable | `donate` neighbourId | `DONATION_COUNTERPARTY_KINDS` gate at `:173` | resolves neighbour, then branch | n/a | `neighbours[]` | band + distance in report | standing delta | `community.ts:173-183` | source-verified |
| Boundary | `trade_with_neighbour` neighbourId | no kind predicate | prices any neighbour | n/a | none blocks | none | sale ledger | `community.ts:730-756` | source-verified (gap) |

## Verdict

**Fully functional** for identity/discovery; the cash/non-cash boundary is broken by **FB-01/NB-01**. Runtime not re-probed.

## Regression scenarios

Positive: `get_community` lists the food bank with band neutral and 3.1 km south. Negative: `trade_with_neighbour` to `neighbour-foodbank` must be rejected after the FB-01 fix.

## Audit frame

Seed `b041-reaudit`, standard shipped ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
