# Reputation

## Scope

Does `recordDefaultReputation` lower buyer standing in observable state?

## What the design says

- [[lat.md/community-welfare#Counterparty reputation]] — "Scores are bounded by `REPUTATION_MIN_SCORE` and `REPUTATION_MAX_SCORE` from `DEFAULT_REPUTATION_SCORE`, banded by `reputationBand`, and moved on defaults by `recordDefaultReputation`."
- [[lat.md/marketing-channels]] — a private default takes a standing hit and is appealable; `restoreDefaultReputation` restores the priced hit.

## Source truth

- `src/farmbench/engine/reputation.ts#recordDefaultReputation` (line 262): `hit = lostCents > 100_000 ? 30 : 25`, then `adjustReputation(state, counterpartyId, -hit, 'forward contract defaulted')`. It writes the score under the **raw** `counterpartyId` it is given.
- Call sites:
  - `src/farmbench/engine/marketing-contracts.ts:1179` — `recordDefaultReputation(next, contract.buyer, haircutCents)` inside the `buyerDefaults` branch (dead without a writer).
  - `src/farmbench/engine/credit.ts:689` — loan/default path (separate).
- Reader: `getBuyerStanding` (`buyer-standing.ts:140`) resolves `standingKeyForBuyer(state, buyerId)` and reads `counterpartyReputationMultipliers(state, standingKey).score` (raw key lookup in `reputation.ts:180`). `standingKeyForBuyer` maps `spot_elevator` and `elevatorStaff` to `elevator` (`buyer-standing.ts:52-75`).
- The delivery-standing half of the score comes from `extendedSystems.marketSalePaths.counterpartyStanding[buyer]` and is read across aliases (`buyer-standing.ts:166-180`), so it does land for the aliased keys.

## Probe evidence (`--seed 1`)

- Pre-default: `getBuyerStanding(spot_elevator).score = 51` (from a prior sale +1), `getCounterpartyReputation(spot_elevator).score = 50` (the `elevator` key).
- After a crafted default (probe `D1`):
  - `counterpartyStanding.spot_elevator: 45` (delivery standing −25).
  - `getCounterpartyReputation(spot_elevator)` = `{ score: 25, defaults: 1, lastReason: 'forward contract defaulted' }` — the hit is written under the raw `spot_elevator` key.
  - `getBuyerStanding(spot_elevator)` = `{ score: 48, band: 'neutral', reputationScore: 51, deliveryStanding: 45, blacklisted: true, blacklistCause: 'list' }`.
- Probe `J1` isolates the alias bug: with only the `spot_elevator` reputation record at 25 and no delivery standing, `getBuyerStanding` still reports `reputationScore: 50` and `score: 50`, because the record is on a key the reader never consults.

## Findings

### F-05 (Medium) — the default reputation hit is written under a key the standing reader does not read

`recordDefaultReputation(next, contract.buyer, ...)` writes `reputation.counterparties['spot_elevator']` (probe `D1`), while `getBuyerStanding(state, 'spot_elevator')` resolves `standingKeyForBuyer` → `'elevator'` and reads `reputation.counterparties['elevator']` (probe `J1`: record 25, reader 50). For the canonical elevator buyer the reputation half of the default is invisible; only the delivery-standing half (−25) survives, so the score drops 51 → 48 instead of ~51 → 38.

**Fix:** in `marketing-contracts.ts:1179` call `recordDefaultReputation(next, standingKeyForBuyer(next, contract.buyer), haircutCents)`, and mirror the same key in `restoreDefaultReputation` / `clearReputationViolations` on the appeal path. Add a regression test that asserts `getBuyerStanding(...).score` drops by the full amount for `spot_elevator`.

### F-06 (Medium) — a granted appeal over-restores reputation above the pre-default baseline

`recordDefaultReputation` subtracts 25 (30 for losses > 100,000c), while `restoreDefaultReputation` adds `APPEAL_REPUTATION_RESTORATION_POINTS = 30` (`marketing-contracts.ts:174`) and decrements `defaults`. Probe `G1`: pre-default `50` → default `25` → granted appeal `55` (net **+5**); standing `50 → 45 → 55`.

**Fix:** restore the exact recorded hit (store `defaultPenaltyPoints` on the counterparty record, or clamp `Math.min(50, score + 30)`), so an appeal returns the buyer to its pre-default standing rather than rewarding it.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **partially works** — a crafted default does move `counterpartyStanding` and the raw reputation record, but (i) the record is written under an alias the standing reader ignores, and (ii) the appeal path over-restores above the pre-default score; without an injected marker nothing moves at all.
