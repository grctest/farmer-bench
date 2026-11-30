# Stage 13 — Donation record durability across ticks

## Claim under audit

Does a donation persist a non-cash record across the next tick and year boundary, is the standing gain reflected in `get_community`, and can a second gain for the same transfer be rejected?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/state/community-state.ts#FoodBankIntakeState` (`:90-98`) | source-verified | receipts + `donationStandingPoints` persisted |
| `engine/community.ts#deriveDonationTransferId:248+` | source-verified | `donation-<year>-<day>-<neighbour>-<sourceId>` |
| `tools/registry/community.ts:198-207` | source-verified | replay guard on persisted receipts |
| `catalog/data/community/neighbours.json` | source-verified | 3.1 km south placement makes it a real nearby neighbour |
| `engine/scoring.ts:407-420` | source-verified | donated points excluded from NAV standing line |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Durable | `donate` | donation tool | receipt written | Night reset keeps receipts/points | intake invariant | `communityReport` donations | no receivable | `community.ts:243-260` | source-verified |
| Replay | same transfer | engine id | no second gain | n/a | receipts persist | `DUPLICATE_DONATION` | no standing gain | `community.ts:198-207` | source-verified |
| Disclosure | `get_community` | always on | read-only | n/a | — | standing, no donated-point split | NAV claim wrong | `community.ts:362` | source-verified (gap) |

## Verdict

**Mostly functional.** Record durability, replay safety and proximity are real; the priced/donated split disclosure gap is **NB-03**. Runtime not re-probed.

## Regression scenarios

Positive: after a tick and year boundary, the receipt persists and standing is reflected. Negative: replaying the same transfer must return `DUPLICATE_DONATION` with no second gain or receivable.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
