# Findings and fixes - forage harvest and storage

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-07-01 - High - Unsafe forage is blocked for sale but can still be fed

- File/symbol: `src/farmbench/engine/waste-system.ts#isUnsafeForageLot`,
  `#unsafeForageConsumptionBlock` (only callers inside `waste-system.ts`) versus
  `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage`.
- Caller chain: herd Night ration -> `consumeStoredForage(inventory, 'hay', kg)`
  consumes any `hay` kg lot; the unsafe-forage gate runs only in the waste Night
  pass, which posts a notice and a once-per-lot/year disposal duty but does not
  remove the lot or stop the ration.
- Before/after: a wet/heated bale with `foragePriceFactor <= floor` is refused
  by `forageLotSaleBlockReason` at sale, yet its mass and book value are
  consumed as herd feed first.
- Ledger/NAV: the herd eats a combustion-risk lot; the disposal duty may still
  post for a lot that no longer exists.
- Fix: filter unsafe lots in `consumeStoredForage` (or at the ration caller)
  through the same `unsafeForageConsumptionBlock`, and skip the disposal duty
  once the lot is gone.
- Regressions:
  - Negative: unsafe hay lot + hungry herd -> lot not consumed, herd stays
    short, disposal notice names the tool.
  - Positive: a sound lot of the same product is consumed normally, and the
    disposal duty posts once for the unsafe lot.

### F-07-02 - Medium - Wet-bale combustion settles in one night

- File/symbol: `src/farmbench/engine/forage.ts#advanceForageNight`,
  `#FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2).
- Before/after: the loss is bounded per night and the heating flag is then
  consumed; a still-wet bale that was not dried does not necessarily heat
  again on the next Night unless the flag re-derives from moisture.
- Fix: keep heating while moisture stays above the severe gate and accumulate
  bounded per-night loss toward the cap.
- Regressions: Negative: wet bale not dried -> heating recurs; Positive:
  dried/moved bale -> heating stops.

### F-07-03 - Low - Every forage implement is non-opening

- File/symbol: `equipment.json` (baler, cutter, roller, mulcher rows) vs
  `starting_fleet`.
- Before/after: a fresh run has no forage chain until acquisition; the
  documented "shared-capacity delay" is only reachable after purchases.
- Fix: none required (documented fleet design); disclose in the prompt/README.
- Regressions: Positive: after buying a cutter + tractor, `mow_forage` is
  available; Negative: before, it is unavailable.
