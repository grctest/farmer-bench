# Stage 2: Discovery and interaction

**Verdict: PASS.** Milltown is discoverable and the documented interaction (donation) is fully reachable with a real public tool.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Discoverable | PASS | `get_community` reports id, kind, standing, band, distance, bearing (`src/farmbench/engine/community.ts:549-565`) | source-verified |
| Donation eligible by kind | PASS | `counterpartyKindForNeighbour` returns `community` for town (`src/farmbench/engine/community.ts:113-119`); `donationPreconditions` accepts it (`src/farmbench/tools/registry/community.ts:268-278`) | source-verified |
| Town distance gate | PASS | town must be ≤ `TOWN_DONATION_MAX_DISTANCE_KM` = 5 (`src/farmbench/engine/community.ts:104`; `src/farmbench/tools/registry/community.ts:279-294`); Milltown is 2.5 | source-verified |
| Cash and product branches | PASS | `donate` handles product (`src/farmbench/tools/registry/community.ts:1364-1481`) and cash (`:1482-1561`) | source-verified |
| Authority required | PASS | `actingAs` must be owner or supervisor (`src/farmbench/tools/registry/community.ts:295-308`) | source-verified |

## Trace

- Public tool/action and schema: `donate` (`neighbourId|neighbour_id|recipient`, `product`, `quantity|qty`, `lotId|lot_id`, `amountCents|amount_cents|amount`, `actingAs|operator|operatorId`).
- Registration / availability: `communityToolEntries`, phase `M/A/E` (`src/farmbench/tools/registry/community.ts:1343-1350`).
- Handler: the `donate` invoke closure (`:1352-1562`).
- Engine mutation: inventory decrement and `commitDonation` (`:335-384`).
- Scheduler / Night caller: `resetFoodBankIntake` via `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:20-32`).
- Persisted state / invariants: `FoodBankIntakeState`; `assertFoodBankIntake` (`src/farmbench/engine/state/invariants-community.ts`).
- Observation / alert: `communityReport` donation rules and intake (`src/farmbench/engine/community.ts:534-547`).
- Ledger / NAV: cash gifts post to `charity` (`src/farmbench/tools/registry/community.ts:1527-1533`); NAV neutralization stage 8.
