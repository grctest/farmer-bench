# Stage 12 — Profit, invariants and repeatability (`dads_place_240`)

**Claim audited**: reconcile a 365-day ownership through purchase/rent, closing, improvement, rent/revenue and sale/renewal; repeat a second season to prove soil/history/zone/tenure persist and `assertStateInvariants` holds; report technical support and economic viability separately.

**Stage verdict**: **Partially functional** — technical repeatability is supported by source; economic viability is **not verifiable** and source arithmetic indicates the entity is not self-funding from the standard opening.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Tick/invariant cadence | `tick.ts#runTick`, `facade.ts#endPhase` (night-only invariant check by default), `state/invariants.ts#assertStateInvariants` on night close and snapshot reads | source-verified | Pass |
| Land buckets survive | `scoring.ts#landMarketValueCents`, `#outstandingObligationsCents`, `#environmentalQualityBreakdown`; `assertNavBreakdownReconciles` | source-verified | Pass |
| History persistence | `field-history.ts` 4-season bound; `withFieldHistoryOncePerCropYear`; zone histories bounded 4 seasons | source-verified | Pass |
| Zone/soil/tenure persistence | zones on `FieldState.zones`, soil on `FieldState.soil`, tenure on `LandParcelState.tenure`; all canonical state | source-verified | Pass |
| Year rollover | `clock.ts#advancePhase` rolls day 365 → next `yearIndex`; `water-rights.ts#normalizeWater` annual reset; `renewLeasesOnNoticeDay` day-185 renewal | source-verified | Pass |
| Cash invariant | `assertLedgerBalanced` and `finance.cashCents = accountBalanceCents(ledger,'cash')` after every sale/buy | source-verified | Pass |
| Guard paths fail safely | below-reserve bid, insufficient funds, lien, crop-stand block, duplicate lease ids, already-held parcel all return specific codes without mutation | source-verified | Pass |

## Full trace (365-day ownership, source-derived)

1. **Day 0 / opening**: standard opening has 10,000,000¢ cash, 5,000,000¢ operating line, one 40-ac home lease. `dads_place_240` is not held; its field does not exist.
2. **Acquire**: `create_lease` (rent ~STORY_COUNTY default) or `buy_land`. `buy_land` requires 38,678,400¢ down in cash (F-01); auction sale (days 120–135) requires ~193,392,000¢ cash.
3. **Improve**: `install_tile` = 22,800,000¢; `apply_soil_amendment`/lime/plan tools available.
4. **Produce**: field soil (silt_loam from B+), history, rotation acceptance, trafficability, drainage all feed agronomy and harvest; no crusted/compacted/stony write-down beyond the published NAV soil-quality rule.
5. **Settle**: lease rent days 1/215 via Night; crop sale posts cash; land NAV = market value if owned, liability if leased; capital gain posts on sale.
6. **Repeat**: second season reads the same persisted field/parcel/history/soil/zone/tenure; ring buffers capped at four seasons; invariants run at each night close. `assertStateInvariants` is a single fail-fast gate reached on every night close and snapshot read.
7. **Terminal**: scoring returns holding and forced-liquidation bases; forced basis applies land haircut 0.9; `terminalSettlementPosting` posts payouts only on the forced basis.

## Economic reconciliation (source-derived, not runtime)

- Outlay to own: 193,392,000¢ purchase+closing (+ optional 22,800,000¢ tile). Annual interest on an 80% LTV land mortgage at `fsaDirectOwnership.ratePct = 6.25` would be ≈9.7M¢/yr on 154,713,600¢ principal — before principal.
- Revenue is bounded by 240 acres of B+ corn/soy at catalog yields/prices; the published scripted reference year is not a proxy for parcel profitability (and the committed reference attempts are marked `profitable: false` per `scoring.md`). No authorized fixed-seed run was performed.
- **Conclusion**: technical support is verifiable; economic viability is **not verifiable** and the standard-opening cash gap makes self-funded acquisition implausible within one 365-day season. Do not read the scripted reference as proof of profitability.

## Findings carried here

- **F-01 (High)** — economic unreachability from the standard opening.
- **F-02 (Medium)** — `assertLand` does not assert field existence/acreage/feature parity, so a forged parcel↔field mismatch would pass the invariant gate on both seasons.
