# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is
runtime-probed.

## F-35-1 (Medium) - Direct channels pay wet bushels at full count with no drying fee or shrink

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#sellDirect`
  (`:1258-1277` calls
  `sellSpotLot(..., dryingFeeCents = 0, paidQuantity = quantity, ...)`);
  compare `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
  (`:476-576`) and `src/farmbench/tools/registry/logistics.ts#settle_elevator`
  (`:1650-1680`).
- Why: the elevator and spot outlets charge `elevatorDryingFeeCents` and cut
  the paid quantity with `elevatorScaleShrink` for moisture above the drying
  gate. `sell_direct` only rejects moisture above the severe gate
  (`assertLotSaleable`) and then settles the full wet quantity at the channel
  premium. The same wet grain bushel yields more cash through direct than
  through the elevator, which is exactly the outlet-parity defect this test
  looks for.
- Exact fix: in `sellDirect`, resolve the grain-handling profile as
  `sellSpotToolEntries` does and pass the shrunk `paidQuantity` plus
  `elevatorDryingFeeCents(...)` into `sellSpotLot`; report both on the result.
  Keep the existing unit conversion for `lb`-denominated oilseed lots.
- Positive regression: an 18% moisture corn lot sold direct pays the drying
  fee and the shrunk bushel count, matching spot/elevator within rounding.
- Negative regression: a dry lot settles at the full quantity with zero drying
  fee, and florist bunch lots (no grain profile) are unchanged.

## F-35-2 (Low) - Elevator/specialty settlement skips the shared persisted hold gate

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/logistics.ts#settle_elevator`
  (`:1439-1990`; imports only `lotBinTemperatureC` from food-safety at `:70`);
  `src/farmbench/tools/registry/markets-specialty.ts` (`:935` uses
  `assertLotSaleable` but never `lotConsumptionBlock` /
  `lotGradeHoldQuarantineBlock`).
- Why: `sell_spot` (`markets-tool-sell-spot.ts:420`) and the shared alternate
  outlets refuse a lot with an active hold, quarantine, unsound grade or egg
  contamination through `food-safety.ts#lotGradeHoldQuarantineBlock`. The
  elevator and specialty paths never read that gate. It is currently
  unreachable because holds are stamped on honey (`lb`), milk and egg lots,
  which `haul_load` refuses (`logistics.ts:979-989`), but a hold on a bushel
  lot would settle unchecked.
- Exact fix: call `lotConsumptionBlock(lot, state.clock, { seed })` (or at
  least `lotGradeHoldQuarantineBlock`) in `settle_elevator` right after the
  lot lookup and in specialty settlement before pricing, returning its code
  with `payableCents: 0`.
- Positive regression: a quarantined bushel lot returns `UNSOUND_LOT` and no
  cash at the elevator.
- Negative regression: a clean lot's ticket and hash are unchanged.

## F-35-3 (Low) - Direct channel relaxes traceability versus the spot gate

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#sellDirect`
  (`:892-898`, `requireTraceability: false`) versus
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`:420`,
  `requireTraceability: residueTestRequired(lot.productId)`).
- Why: traceability is part of the shared consumption gate. A residue-tested but
  untraceable lot is refused by spot with `TRACEABILITY_INCOMPLETE`, while a
  direct sale skips that refusal and runs the residue draw with
  `traceable = false`.
- Exact fix: pass the same expression as spot
  (`requireTraceability: residueTestRequired(lot.productId)`) and keep any
  deliberate produce exception explicit per channel instead of a blanket
  `false`.
- Positive regression: an untraceable egg/honey-like tested lot is refused
  identically at spot and direct.
- Negative regression: ordinary grain lots without a residue-required product
  still pass as before.

## F-35-4 (Low) - Undeclared channel unit silently defaults to bushels

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#sellDirect`
  (`:596-610`); `src/farmbench/engine/direct-channels.ts#channelSaleUnit`
  (`:42-47`).
- Why: when a channel has neither `capacity_unit` nor a `unit_by_crop` entry
  for the crop, `expectedUnit` is `undefined`, so the lot filter accepts any
  unit, while `saleUnit` defaults to `'bu'` and the per-bushel price is applied
  to the lot quantity. `cover_mix_service` declares no unit at all in
  `catalog/data/markets/markets.json`.
- Exact fix: when neither unit source is declared, derive the expected unit
  from the resolved lot (or refuse with `UNIT_MISMATCH_CODE`) instead of
  defaulting to `bu`; e.g. in `channelSaleUnit`, take the lot unit as the third
  argument and use `'bu'` only when the lot is bushel-denominated.
- Positive regression: a kg cover-mix lot cannot be priced with a per-bu quote.
- Negative regression: legacy grain channels with bushel lots still settle.

## Counts

Critical 0, High 0, Medium 1, Low 3.
