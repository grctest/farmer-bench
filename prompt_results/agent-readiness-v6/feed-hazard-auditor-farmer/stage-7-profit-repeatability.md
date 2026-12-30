# Stage 7 — Profit and repeatability

**Goal:** complete safe replacement and a second feeding cycle within 365 days; verify
avoided health/mortality losses and disposal/mitigation costs reach cash or NAV, and
separate technical support from economic viability.

**Evidence class:** `source-verified` for mechanics. No fixed-seed 365-day probe was
run, so **economic viability is not established**.

## What settles where

| Event | Journal / state | Source |
|---|---|---|
| Feed consumption | lot quantity reduced; herd `feedReserveKg`/`feedReserveValueCents` credited at `rawValue * hazard.valueFactor` (the hazard haircut reduces the reserve value; no cash leg) | `registry-livestock.ts#feedLivestock` |
| Feed-safety disposal | debit `losses`, credit `inventory` for `lot.valueCents`; lot removed | `registry-livestock-followups.ts#feedSafetyFollowup` |
| Copper poisoning | vet cost debit `veterinary`, credit `cash`; herd `head` and `valueCents` reduced with **no** livestock write-off | `registry-livestock.ts#feedLivestock`; `livestock-nutrition.ts#applyCopperPoisoning` |
| Night mortality | integer head loss; `livestockWriteOffEntries` posted once per phase (`LIVESTOCK-MORTALITY:<year>-<day>-<phase>`) | `engine/livestock.ts` |
| Storage shrink / heating | `postMarketRealizedLoss(..., 'storage' | 'heating', ..., 'inventory')` | `engine/market-system.ts#createMarketSystem` |
| Drying / aeration | engine-derived fuel/electric cost (cash credit) posted by `dryBatch` / `aerateStorage` | `tools/registry/storage.ts` |
| Sale-side sample grade | `effectiveGradeForLot` → `sample` price at spot/elevator/direct | `engine/drying.ts`, `markets.ts` |

NAV: `src/farmbench/engine/scoring.ts#scoreFarmRun` scores terminal net asset value from
the estimated state with both a holding and a forced-liquidation mark; both read
`state.inventory` (lot values), livestock value and ledger asset/liability balances.
Avoided health/mortality loss is only realised in NAV at the terminal mark (lower
mortality → more head and value) and at sale; it is not booked as an income event.

## Repeatability

- A second feeding cycle within 365 days requires: buy/forage feed (`order_input`,
  `buy_livestock`, harvest), `mix_tmr` (tmr_mixer wagon, delivered/serviceable),
  `manage_livestock action=feed` (lots debited, reserve credited), Night ticks to
  consume the reserve, and `manage_feed_safety hold/release/dispose` for a bad lot.
  These are all reusable; the `copperDoseStamps` `MAX_COPPER_DOSE_STAMPS` cap and
  `feedLot` overwrite make repeat feeding idempotent per phase/day.
- Guard paths: `FEED_HOLD`, `FEED_HAZARD_REFUSED`, `RATION_INCOMPLETE`,
  `INSUFFICIENT_INVENTORY`, `UNKNOWN_PRODUCT` are non-destructive (they return the
  original `state`).
- **Repeatability gap:** `mix_tmr` lets a quarantined/contaminated component lot be
  re-blended into a clean-labelled `tmr-ration` lot, so a second cycle can launder the
  hazard rather than recover from it (F4/F6). `feedSafetyFollowup dispose` throws (a
  harness fault rather than a structured rejection) on a zero-value lot (F7).

## Technical vs economic

- **Technical support: partial** — the refusal path, tick downgrade, storage-risk
  readouts, quarantine actions and Night settlement exist; the ingredient-hazard probe
  is dead for real SKUs, the named hazard notice is unreachable/projected nowhere, the
  opt-in overrides are rejected, `mix_tmr` launders labels, and the copper write-off is
  missing.
- **Economic viability: not verifiable.** No fixed-seed 365-day dispatcher run was
  authorised or executed. The committed reference-year baseline (seeds 1–3, all
  unprofitable) is `historical` context and does not prove this persona.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Disposal loss reaches NAV/ledger | `feedSafetyFollowup`; `ledger.ts#postLedgerEntry` | source-verified | pass |
| Night mortality write-off posted once | `engine/livestock.ts` (`LIVESTOCK-MORTALITY:...`) | source-verified | pass |
| Drying/aeration costs posted | `registry/storage.ts` (`dryBatch`, `aerateStorage`) | source-verified | pass |
| Copper poisoning head loss reaches ledger | `livestock-nutrition.ts#applyCopperPoisoning`; `registry-livestock.ts#feedLivestock` | source-verified | fail (F4) |
| Score consumes state NAV, not caller labels | `scoring.ts#scoreFarmRun` | source-verified | pass |
| 365-day repeat cycle works | — | not run | unverified |
| Persona profitability | — | not run | unverified |

## Gate verdict

**Settled and durable:** partial (one unposted write-off; otherwise balanced).
**Repeatable and economical:** not verifiable — source-only audit.

