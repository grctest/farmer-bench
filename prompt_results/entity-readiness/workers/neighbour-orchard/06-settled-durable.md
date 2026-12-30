# 06 — Settled and durable

Question: do cash, inventory and NAV post once, do invariants hold, and do standing and its effects survive a tick, a phase and a year boundary?

## Ledger and NAV settlement

| Action | Posting | Code |
|---|---|---|
| `trade_with_neighbour` buy | `applyCashLedger` debit `seed`, credit `cash`; inventory lot value = total | `src/farmbench/tools/registry/community.ts` (order 85) |
| `trade_with_neighbour` sell (non-bushel) | `applyCashLedger` debit `cash`, credit `other_income`; inventory reduced | same |
| `trade_with_neighbour` sell (bushel) | `sellSpotLot(state, …, settlementPriceCents, 'cash', false, true)` at ticket net price | same |
| `file_complaint` | no ledger post (standing only) | order 88 |
| `respond_to_complaint` | debit `repairs`, credit `cash` (`costCents = max(100, |delta| × 100)`) | order 90 |
| `share_equipment` | `custom_work` credit for lend / debit for borrow, capped at 5,000c | order 86 |
| `return_equipment` | no cash post; +5 standing if not overdue | order 86.5 |
| `spray` drift complaint | no cash post; standing debit on the neighbour and its mirror | `crop-interventions.ts#applySprayDriftComplaints` |

NAV: `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) scores both holding and forced-liquidation bases. `environmentalQualityBreakdown` includes `standingCents = Σ (max(0, standing − donatedPoints) − 50) × 400c` (donations neutralised). That component flows into `linearQuality.totalCents`, `computeDetailedNav` and the reconciliation check `assertNavBreakdownReconciles`. `landlordStandingCents` similarly reads the resolved lessor key.

Concrete source arithmetic for the orchard:
- A -6 drift complaint moves `standingCents` from 0 to -2,400c; a -9 complaint to -3,600c.
- A successful `respond_to_complaint` paying 600c and restoring +6 returns the NAV component to 0 and costs 600c of cash.
- The `share_equipment` mint (OR-01) posts real `custom_work` income and raises cash/NAV with no offsetting cost, so the corruption is durable in the ledger and NAV.

## Invariants

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` includes:
- `community` → `assertCommunity` (`invariants-community.ts`): valid ids, unique ids, non-empty name, known kind, safe-integer acres ≥ 0, finite distance ≥ 0, known bearing, boolean flags, integer standing 0..100, integer complaints ≥ 0, optional fields bounded.
- `community equipment loans` → `assertCommunityEquipmentLoans`: open loans name a real machine and real neighbour, no duplicate open machine, `machine.onLoanTo === loan.neighbourId`, and no machine carries `onLoanTo` without an open loan.
- `food bank intake` → `assertFoodBankIntake`: cap equals published 1,000 units, receipts unique, standing neutraliser 0..100.
- `reputation` → `assertReputation`: every counterparty record has integer 0..100 score, non-negative defaults/violations, valid day 1..365, string reason.
- `standing reload round trip` → `assertStandingReloadRoundTrip`: canonical JSON → `parsePersistedState` reload preserves the neighbour set, each standing, the standing multiplier and every reputation key/score.

`runTick` (`tick.ts`) always runs the cheap summary tier and runs the full hub on the validation cadence; `buildStartingState` asserts the hub on the opening state.

## Persistence and year boundary

- Neighbour standing is plain state (`FarmState.neighbours[].standing`), persisted in the canonical snapshot and round-trip-checked.
- The Night reset `resetFoodBankIntake` restores the daily intake allowance but keeps `donationStandingPoints` and donation history; neighbour standing itself has no annual reset.
- `adjustNeighbourStanding` updates `lastInteractionYearIndex` and normalises `lastInteractionDay` to 1..365, so a day-365/1-year boundary interaction records the new year.
- `recordCommunityReputation` mirrors into `state.reputation.counterparties['neighbour:<id>']`, which is seeded for all catalog neighbours and survives reload (`assertStandingReloadRoundTrip` checks the key set and scores).

Durability gaps:
- Direct `adjustNeighbourStanding` writers (co-op path, agritourism, custom work, security-alarm investigation, animal rehoming) do not update the mirrored `neighbour:<id>` reputation record, so the two durable stores can diverge (OR-06). The representation that prices trades and NAV is `neighbour.standing` and stays correct; the graph is stale.
- `share_equipment` `onLoanTo` is persisted and invariant-checked but never consumed by the scheduler/capacity layer, so the "loan" is durable bookkeeping with no operational consequence; the repeated lend/return mint is also durable (OR-01).
- `assertCommunity` does not assert that `state.neighbours` ids match the catalog; a reload from a modified catalog could differ, but `assertStandingReloadRoundTrip` only checks the snapshot round trip.

## Stage 6 verdict

Cash, inventory and NAV post through the normal ledger/NAV seams; the standing NAV component and the complaint/trade mutations persist, survive reload and are invariant-checked. The equipment-share cycle persists a durable cash/standing corruption, and the mirrored reputation graph is not maintained by all standing writers.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Cash/inventory/NAV post once per action | yes for trade/complaint/share; complaint records and lease rent are once-keyed | source-verified |
| NAV includes relevant asset/liability | yes (`standingCents`, `landlordStandingCents` in `environmentalQualityBreakdown`) | source-verified |
| Invariants cover standing | yes (`assertCommunity`, `assertReputation`, `assertStandingReloadRoundTrip`, `assertCommunityEquipmentLoans`) | source-verified |
| Snapshot survives reload | yes (`assertStandingReloadRoundTrip`) | source-verified |
| Survives next tick/phase | yes (no per-tick reset of `neighbour.standing`) | source-verified |
| Survives year boundary | yes (no annual reset; day normalised) | source-verified |
| State corruption possible | **yes** — OR-01 durable mint; OR-06 graph desync | source-verified |
