# Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year of interactions with `neighbour-town` through any price/term change and reputation movement, repeat a second season to prove standing persists, and report technical support and economics separately.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Donation economics | cash gift: `gain = min(12, 2 + floor(amountCents/25000))`; `intakeUnits = ceil(amountCents/100)`; cap 1,000 units/day | `tools/registry/community.ts:112-120,1602-1630` | `source-verified` |
| Product donation gain | fixed +8 standing per accepted lot | `registry/community.ts:1538-1548` | `source-verified` |
| Intake reset | Night resets `remainingUnits` to 1,000, keeps receipts + standing points | `engine/community.ts:328-344`; `finance/lifecycle-night.ts:15-24` | `source-verified` |
| NAV settlement | donated points neutralise standing NAV credit; `standingCents = (priced − 50)×400` | `engine/scoring.ts:657-677` | `source-verified` |
| Score fold | `scoreFarmRun` includes `environmentalQualityBreakdown` | `engine/scoring.ts:1408-1436` | `source-verified` |
| Tick durability | `runTick` → `assertSummaryInvariants` + `assertStateInvariants` | `engine/tick.ts:83-120` | `source-verified` |
| Year boundary | `neighbour.standing`, `donationStandingPoints` survive `resetFoodBankIntake` | `engine/community.ts:328-344` | `source-verified` |
| **Money mint** | `share_equipment` credits `feeCents` per lend; `return_equipment` adds +5 standing; no cap/cooldown/Night sweep | `registry/community.ts:1195-1414` | `source-verified` |
| Receipt growth | `commitDonation` appends without trim; invariant throws > 10,000 receipts | `registry/community.ts:378-388`; `state/invariants-community.ts:91-93` | `source-verified` |
| Shared window | one global `foodBank.remainingUnits` shared by town and food bank | `engine/state/community-state.ts:58-65`; `community.ts:328-344` | `source-verified` |

## Trace

### Fixed-seed year (source-derived, no runtime probe)

- **Seed:** `workers-18-neighbour-town`; **ruleset:** `standard`; **opening:** `buildStartingState(catalog)`; **horizon:** 365 days × 4 phases = 1,460 ticks.
- **Donation path economics:** a 100,000-cent ($1,000) cash gift to `neighbour-town` consumes all 1,000 intake units and yields `min(12, 2 + floor(100000/25000)) = 6` standing. A product gift of a sound lot yields `+8` standing for ≤1,000 units. Over a year every phase is a possible window, but the daily intake resets only at Night.
- **No town-specific price/term consequence:** a town donation has no revenue outlet to repay. The only induced economic read is `averageCommunityStanding` feeding agritourism gross revenue (`diversified-enterprises.ts:680-684`) and the NAV conduct book, which neutralises donated points exactly. So a year of donations to the town is a net **cash/inventory cost with no direct return** — economic viability cannot be established by this entity alone.
- **Complaint path:** a drift/noise/trespass complaint lowers the town standing and the reputation mirror; the town's standing then lowers the farm-wide average and the NAV conduct read (above 50 it is a credit; below 50 it is a write-down of 400c/point).
- **Second season:** `state.neighbours` and `state.extendedSystems.foodBank.donationStandingPoints` are not reset at the year boundary, so standing carried through the second season persists (source-verified). `resetFoodBankIntake` restores only `remainingUnits`.

### Invariants and durability

- `assertNeighbours`: integer standing 0..100, unique ids, valid bearing/distance (`state/invariants-community.ts:17-70`).
- `assertReputation`: every counterparty record bounded 0..100, integer marks (`:200-236`).
- `assertFoodBankIntake`: `dailyCapUnits === 1,000`, `remainingUnits` ≤ cap, receipts ≤ 10,000 (`:75-120`).
- `assertCommunityEquipmentLoans`: each open lend has matching `machine.onLoanTo`, no duplicate open loan on one machine (`:145-198`).
- `runTick` validates summary invariants after every phase and the full hub on the Night-close cadence (`tick.ts:83-120`).

### TWN-C1 loop (Critical, source-verified arithmetic)

Starting from `buildStartingState` with an owned machine of condition 100:
1. `share_equipment {neighbourId:'neighbour-town', machineId, direction:'lend'}` → `feeCents = min(5,000, customWorkRevenueCents(5,000, 1)) = 5,000` credited to `custom_work` + `cash`; loan opened.
2. `return_equipment {loanId}` → loan `returned`, `+5` town standing via `mirrorNeighbourStanding`.
3. Repeat steps 1–2 in the same or next phase: no cap on `communityEquipmentLoans`, no cooldown, no per-day cap, no Night sweep, and `onLoanTo` has no capacity consumer (`rg onLoanTo src/` shows only the loan paths/invariant).
Net per cycle: **+5,000 cents cash and +5 standing**, unbounded. This is a **money mint and standing mint** (Critical).

### TWN-M4 receipt growth

`commitDonation` appends to `foodBank.donations` and `resetFoodBankIntake` preserves the full array. The invariant throws when `donations.length > 10_000` (`invariants-community.ts:91-93`). A long-lived state therefore reaches a harness `TypeError` instead of a graceful cap. Typical per-day receipt count is bounded by distinct lots/neighbours (cash is one per day per neighbour thanks to `deriveDonationTransferId`), so the threshold is month/year-scale.

### TWN-L1 shared window

`FoodBankIntakeState.remainingUnits` is a single global counter (`community-state.ts:58-65`). A town donation and a food-bank donation on the same day consume from the same 1,000-unit pool; the intake window is not per counterparty.

## Status

- Repeatable/economical: **not satisfied** — the equipment loop is economically exploitable without bound; town standing is a cost with no direct town price; donations persist across seasons as required.
- Technical support: **partial** — core identity/persistence/invariants exist and behave deterministically, but the cash-mint and receipt-growth bugs plus the un-priced town standing block a clean 365-day loop.
- Economics: **not viable by this entity alone** (no priced town outlet); no runtime probe performed.
- Evidence class: `source-verified`
