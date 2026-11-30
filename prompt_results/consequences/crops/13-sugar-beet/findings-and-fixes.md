# Findings and fixes (sugar beet)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Medium | 1 | F-SB-01 |
| Low | 1 | F-SB-02 |

## Open findings

### F-SB-01 — Medium

Finding: Defoliation-timing grade link unconfirmed beyond scope check

File and symbol: ``src/farmbench/engine/machinery.ts#headerCoversCrop``

Fix: Wire a defoliation work-order precondition into the harvest completion path (persist timing, price tare/breakage on the lot) or document scope-check as the only gate.

Positive regression: harvest with scoped lifter after timely defoliation, assert base tare

Negative regression: skip/mistime defoliation, assert persisted tare/breakage penalty, no silent pass.

### F-SB-02 — Low

Finding: Next-season plow obligation enforcer unconfirmed

File and symbol: ``src/farmbench/engine/crop-quality.ts#rotationPathogenPressure``

Fix: Wire or document the plow precondition for the follower stand after beet.

Positive regression: plow then plant follower, assert pressure clears for a charge

Negative regression: skip plow, assert legacy penalty persists.

## Resolved since prior audit

- Prior F-H1 (0.8x fallback, not hard refusal): Resolved as intended design — `src/farmbench/engine/timing-curves.ts#contractSaleMode` + `#CONTRACT_FALLBACK_FACTOR` (0.8); `CONTRACT_GATED_CROPS` alias of `#CONTRACT_DISCOUNTED_CROPS`; observability copy states `no open contract: harvest and sale still work at the 0.8x spot/feed fallback, not a hard gate` (`tools/registry/observability.ts`). Expectation corrected: fallback IS the coop gate.

- Prior F-H2 (no paid clamp protection): Resolved — `src/farmbench/tools/registry/storage.ts#protectClampPaid` (`PROTECT_CLAMP_COST_CENTS` 1,200) consumes `src/farmbench/engine/crop-quality.ts#protectClampLot` (+0.1 storability, 0.95 cap), registered in `storageToolEntries`; `rootHoldingDays`/`rootHoldingWindowStatus` exported and read by `observability.ts` and `observe-views-slices.ts`.

- Prior F-M2 (above-1 factor cash effect): Resolved as source-verified calculation — `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality` clamps 0.75–1.2 and feeds `settledLotPriceCents` → `buildSettlementTicket`; runtime dispatcher success not probed, per source-only limits.

- Prior F-M1 (defoliation gate caller): Partially resolved — scope rejection path verified at `registry-work-order-activation.ts`, `registry/machinery-configure.ts`, `scheduler/machine-capability.ts` via `#headerCoversCrop`/`#checkMachineConfigure`; timing-to-grade pricing remains open as F-SB-01.

- Prior F-L1 (plow enforcer): Still open as F-SB-02; rotation persistence itself verified via `#rotationPathogenPressure`.

## Verified as current (not findings)

- Sucrose 11–21% / tare 4–20% / factor 0.75–1.2 via `sugarBeetQuality` + `sugarBeetValueFactorForMeasuredQuality` — source-verified.

- `rootHoldingDays` + `rootHoldingWindowStatus` + `rootHoldingAlerts` (`enablingTool: sell_spot`) — source-verified.

- `advanceStoredCropQuality` single nightly writer, 0.95 cumulative-loss cap — source-verified.

- `FINAL_PLANTING_VOID_FACTOR` 0.7, `CONTRACT_FALLBACK_FACTOR` 0.8, catalog 4,800¢/t coop basis — committed-artifact.

- `protectClampPaid` 1,200¢ once-only paid recovery — source-verified.

- `postLedgerEntry` once-only; `computeNav` / `forcedLiquidationNav`; `assertStateInvariants` — source-verified.
