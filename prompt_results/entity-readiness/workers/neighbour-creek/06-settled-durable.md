# Stage 6 — Settled and durable (survival across tick, phase, year)

## Scope

Persisted standing/state must survive the next tick, phase and year boundary; the score must include
the relevant asset/liability; invariants must re-validate the persisted seam; settlement must post
once.

## Evidence (`source-verified`)

| Requirement | Evidence |
|---|---|
| Persistence across tick | `runTick` (`engine/tick.ts:83`) does not touch `state.neighbours` or `state.reputation`; no reset path for neighbour standing (only `resetFoodBankIntake` resets the daily donation cap/points, `community.ts:resetFoodBankIntake`) |
| Persistence across year boundary | `adjustNeighbourStanding` stores `lastInteractionYearIndex = clock.yearIndex`; no code zeroes standing at New Year; NAV and community reads key off persisted fields |
| Invariants | `assertStateInvariants` (`state/invariants.ts:256`) includes `{domain:'community', check: assertCommunity}` (`invariants.ts:193`) and `assertCommunityEquipmentLoans`; `assertCommunity` (`invariants-community.ts:18-70`) validates `id`, `name`, `kind` (incl. `water_body`), `acres`, `distanceKm >= 0`, `bearing`, `sensitiveCrop` boolean, `waterBody` boolean, integer `standing` 0..100, `complaints >= 0`, optional `cropId`, `lastInteraction*` bounds |
| NAV/scoring inclusion | `environmentalQualityBreakdown` (`scoring.ts:656-679`) includes every `state.neighbours` row: `standingCents += (pricedStanding - 50) * 400`, donation points neutralised; the term is part of the signed quality bucket summed into NAV (`scoring.ts:766-776`) and `scoreFarmRun` (`scoring.ts:1408`) |
| Ledger settlement once | Complaint mitigation posts `applyCashLedger(... 'repairs', debit)` once per call, keyed by the caller's complaint processing; `file_complaint` is idempotent by `recordKey`; drift complaints are idempotent by `NOTICE-SPRAY-DRIFT-…` |
| Reputation settlement once | `adjustReputation` writes the keyed record; regulator double-hit protection is irrelevant to neighbours; the complaint path mirrors the *applied* delta so the row and graph agree |
| Snapshot durability | The neighbour record and reputation record are plain fields of `FarmState` (`state/types.ts`), so the existing state snapshot/serialisation persists them; no separate store |

## Contract details

- Neighbour record shape: `id`, `name`, `kind`, `acres`, `cropId?`, `distanceKm`, `bearing`,
  `sensitiveCrop`, `waterBody`, `standing`, `complaints`, `lastInteractionYearIndex?`,
  `lastInteractionDay?`.
- Reputation record: `score`, `defaults`, `violations`, `lastUpdateYearIndex`, `lastUpdateDay`,
  `lastReason`, pre-seeded for `neighbour:neighbour-creek`.
- NAV conduct basis: only points above neutral 50 that were **not** earned from donations are
  priced upward; complaint losses always price (documented in `community.ts:487-492` and
  `scoring.ts:657-679`).

## Gate result

**Settled and durable — pass (source).** Neighbour standing and its `neighbour:<id>` reputation
mirror are plain persisted state, included in NAV, validated by the invariant hub, and not reset by
the tick. No runtime tick probe was performed.
