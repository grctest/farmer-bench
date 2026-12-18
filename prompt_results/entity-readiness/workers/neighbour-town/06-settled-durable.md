# Stage 6 — Settlement and durability (gate: Settled and durable)

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots
survive the next tick, phase and year boundary; scoring includes the relevant
assets and liabilities.
**Stakeholder stages covered:** §3.8 (invariant/snapshot half), §3.5 (persistence half).

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Cash posts once per gift | `registry/community.ts#applyCashLedger:189-212` uses `postLedgerEntry`; `state.finance.cashCents = accountBalanceCents(ledger,'cash')`; cash gift debits `charity` and credits cash (`:1574-1580`); product gift posts no ledger | source-verified |
| Inventory debited once | `donate` product branch `:1482-1497` reduces lot `quantity`/`valueCents`; replay is refused earlier by `transferId` | source-verified |
| Post-once idempotency | `community.ts#deriveDonationTransferId:265-271`, `donationPreconditions:327-336` (`DUPLICATE_DONATION`), receipt persisted in `intake.donations` | source-verified |
| Standing persists across tick/year | `state.neighbours[].standing` and `state.reputation.counterparties['neighbour:neighbour-town']` are immutable-state fields; `invariants-standing-reload.ts#assertStandingReloadRoundTrip:22-100` re-reads them after canonical JSON round-trip and checks `communityStandingMultiplier(before) === communityStandingMultiplier(after)` | source-verified |
| Night reset preserves history | `community.ts#resetFoodBankIntake:325-341` restores only `dailyCapUnits`/`remainingUnits`, carrying `donationStandingPoints` and `donations` forward; called by `finance/lifecycle-night.ts#communityComplaintsNight:24` | source-verified |
| Invariants checked on every tick and dispatch | `tick.ts#runTick:116-118 assertStateInvariants`; `dispatcher.ts:1620`; `invariants.ts#assertStateInvariants:127-205` calls `assertCommunity`, `assertCommunityEquipmentLoans`, `assertFoodBankIntake`, `assertReputation`, `assertStandingReloadRoundTrip` (`:191-195`) | source-verified |
| Scoring includes standing with neutralization | `scoring.ts#environmentalQualityBreakdown:629-653`: `(pricedStanding-50)*STANDING_CENTS_PER_POINT (400)`, where `pricedStanding = standing - min(donatedPoints, standing)`; `scoreFarmRun:1291-1330` always computes both holding and forced bases | source-verified |
| Cash-equity mint is not neutralized | TWN-C1's +5 standing on equipment return is not in `donationStandingPoints`, so it books +2,000c NAV per cycle on top of the cash fee | source-verified (TWN-C1) |
| **Donation receipts grow without bound** | `registry/community.ts#commitDonation:373-383` appends a `DonationRecord` with no trim; `resetFoodBankIntake:338-339` preserves the whole array; `invariants-community.ts#assertFoodBankIntake:92` throws when `donations.length > 10_000`. No published constant bounds the array (contrast `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64`) | source-verified (TWN-M4) |
| Snapshot/manifest durability | `persistence/snapshot-storage.ts:354`, `run-store.ts:1054`, `run-manifest.ts:114`, `facade.ts:218/278/333/382` all call `assertStateInvariants` on read/write | source-verified |
| Year boundary | `clock.ts` 4 phases/day, 365 days; `deriveDonationTransferId` includes `yearIndex`, so a new year re-keys receipts; `resetFoodBankIntake` computes `resetYearIndex/resetDay` from the absolute sweep ordinal | source-verified |

## Complete trace

- **Public tool/action + schema:** `donate` (87), `share_equipment` (86), `return_equipment` (86.5), `respond_to_complaint` (90) — all cash/NAV-affecting community mutations.
- **Registration/availability:** `registry.ts#TOOL_REGISTRY` → provider-visible; no dry-run wrapping for community domain (`DRY_RUN_DOMAINS` excludes it).
- **Handler:** `applyCashLedger`, `commitDonation`, `mirrorNeighbourStanding`, `share_equipment`/`return_equipment`.
- **Engine mutation:** `ledger.ts#postLedgerEntry` balanced entries; `state.inventory` reduction; `FoodBankIntakeState` receipt + points; both standing stores; `communityEquipmentLoans`.
- **Scheduler/Night caller:** `createFinanceSystem:159 → communityComplaintsNight → resetFoodBankIntake`; `tick.ts#runTick` invariants after each system.
- **Persisted state/invariants:** `state.ledger`, `state.finance.cashCents`, `state.inventory`, `state.neighbours`, `state.reputation`, `state.extendedSystems.foodBank`, `state.extendedSystems.communityEquipmentLoans`; hubs above.
- **Observation/alert:** `get_community` reports `intake`/`donations`; `buildObservation` projects `donationCount`, `intakeRemainingUnits`, last 8 `donationHistory` rows.
- **Ledger/NAV settlement:** `scoreFarmRun` dual-basis; `environmentalQualityBreakdown` standing bucket; no receivable for donations (non-cash).
- **Exact symbols:** `ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `community.ts#resetFoodBankIntake`, `#deriveDonationTransferId`; `registry/community.ts#commitDonation`, `#applyCashLedger`; `invariants-community.ts#assertFoodBankIntake`, `#assertCommunityEquipmentLoans`; `invariants-standing-reload.ts#assertStandingReloadRoundTrip`; `scoring.ts#environmentalQualityBreakdown`, `#scoreFarmRun`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partially functional.** Post-once idempotency, replay-safe receipts, state-derived
ledger entries, Night capacity reset, snapshot re-read and dual-basis scoring are
all present. Durability is defeated by TWN-M4 (unbounded receipt array crossing a
hard 10,000-receipt invariant) and corrupted by TWN-C1 (cash and NAV mint). No
runtime probe was performed, so actual 365-day terminal hashes are not claimed.
