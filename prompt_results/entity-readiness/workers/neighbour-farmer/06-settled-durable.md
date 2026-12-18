# Stage 6 — Settled and durable

Persona: seed `farmbench-audit-neighbour-hansen-01`, standard ruleset, default home-place farm, 365-day horizon. All rows **source-verified**; no tick/year-boundary runtime probe was performed, so the stage is *not verifiable* end to end even though the persistence seams are live in source.

## Evidence matrix

| Durability check | Persisted seam | Exact source symbol | Evidence | Result |
|---|---|---|---|---|
| Trade cash posts once, balanced | ledger debit `seed`/`other_income`/`crop_sales`, contra `cash`; `finance.cashCents` re-derived from ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/tools/registry/community.ts#applyCashLedger` | source-verified | Pass (source) |
| Inventory lot persists on buy, decrements on sell | inventory row `NB-<neighbour>-<year>-<day>-<n>` with integer quantity and `valueCents` | `src/farmbench/tools/registry/community.ts` (~944-967, ~1121-1141) | source-verified | Pass (source) |
| Standing/complaints survive save/load and tick | `neighbours[]` is first-class `FarmState`; invariants validate standing 0..100, complaints, records | `src/farmbench/engine/state/types.ts#NeighbourState`, `src/farmbench/engine/state/invariants-community.ts` (~16-64) | source-verified | Pass (source) |
| Reputation mirror survives | `state.reputation.counterparties['neighbour:<id>']` written by `recordCommunityReputation` | `src/farmbench/engine/reputation.ts#recordCommunityReputation`, `#adjustReputation` | source-verified | Pass (source) |
| Equipment loan survives and is internally consistent | `extendedSystems.communityEquipmentLoans[]` with `onLoanTo` on the machine; invariant requires one open loan per loaned machine | `src/farmbench/engine/state/invariants-community.ts` (~140-191); `src/farmbench/engine/state/types.ts#CommunityEquipmentLoan` | source-verified | Pass (source) |
| Donation receipt + standing neutralization survive Night | `extendedSystems.foodBank` receipts/standing points; `resetFoodBankIntake` restores cap but keeps receipts | `src/farmbench/engine/community.ts#resetFoodBankIntake`; `src/farmbench/engine/finance/lifecycle-night.ts` (~19-24); `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` | source-verified | Pass (source) |
| Night / year-boundary complaint persistence | `applyCommunityComplaintEvents` keys records by year/day; `lastInteractionYearIndex`/`lastInteractionDay` stamped by `adjustNeighbourStanding` | `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`, `#adjustNeighbourStanding` (~566-569) | source-verified | Pass (source) |
| NPC arena and slot bookings survive nightly refresh | `advanceCompetitorArenaState` re-creates `elevatorSlots` carrying prior `farmBookedUnits`; NAV/cash advanced once per day | `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` (~319-332), `#elevatorSlots` (~134-148) | source-verified | Pass (source) |
| Scoring includes neighbour standing and excludes donated points | NAV conduct adjustment `(pricedStanding−50)×STANDING_CENTS_PER_POINT`, donated points removed | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (~629-652, ~736) | source-verified | Pass (source) |
| Invariants survive next tick | community, food-bank, loan, elevator-slot and ledger-balance invariants run in the invariant hub | `src/farmbench/engine/state/invariants-community.ts`, `src/farmbench/engine/state/invariants-advanced-systems.ts` (~724-737), `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | source-verified | Pass (source) |

## Complete trace (settled and durable)

- Money: `postLedgerEntry` requires debits = credits and appends a monotonic `POST-` key; `applyCashLedger` resets `finance.cashCents` from `accountBalanceCents(ledger,'cash')`, so cash cannot drift from the journal. Neighbour buy/sell/donation mitigation/loan fee all post through this one path.
- Standing/reputation: `adjustNeighbourStanding` clamps to 0..100 and writes `lastInteraction` day/year; `recordCommunityReputation` mirrors the same delta into `reputation.counterparties['neighbour:<id>']`. Both are ordinary serialized state fields, so snapshot/save/load preserve them. Donated standing points are tracked separately and removed in scoring, so a gift does not mint NAV.
- Year boundary: complaint record ids and loan due days embed `yearIndex`; `advanceCompetitorArenaState` preserves `farmBookedUnits` across the daily/yearly slot refresh; `resetFoodBankIntake` restores the intake cap while retaining history. Nothing in source resets standing at a tick or year boundary.
- **Not proven**: that a full 365-day run reaches terminal state without a harness fault, or that a second season actually round-trips these seams in the live dispatcher. That requires a runtime probe, which the operator forbade; committed artifacts (`docs/reference/*`, test fixtures) are dated evidence only.

**Result: Not verifiable source-only.** All persistence mechanisms are present and source-verified; no runtime confirmation is claimed.
