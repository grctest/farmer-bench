# Stage 7 — Tool and catalog wiring

**Status: catalog and tools are wired; `flower_cull` is dead for cull-graded flower lots.**

- Probe: `bun .../probes/probe-flower-grade-edges.ts 1` (and seed 2).
- Observed:
  - `sell_direct` cull lot → `flower_cull`: `UNSOUND_LOT`, `enablingTool: sample_lot`,
    payable 0, **cash Δ 0**; `sample_lot` returns `UNKNOWN_PROGRAMME` /
    `enablingTool: get_specialty_terms`; retry is still `UNSOUND_LOT`.
  - `sell_direct` cull lot → `florist_direct`: `UNACCEPTED_GRADE`, 10 bunches disposed,
    **cash Δ −250**, no `enablingTool`, remaining lot 100 → 90.
- Symbols inspected: `src/farmbench/catalog/data/markets/markets.json`
  (`florist_direct` / `flower_cull`), `src/farmbench/tools/registry/market-channels.ts`
  (`sell_direct`), `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`,
  `#lotConsumptionBlock` (line 928), `src/farmbench/tools/registry/markets-specialty.ts#sample_lot`,
  `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`),
  `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`, `#isCullChannel`.

## Wiring that works

- Catalog: `florist_direct` accepts `florist_a/b/c`, 18% premium, 2400 bunches/day;
  `flower_cull` accepts `cull`, −60%, 900 bunches/day; both declare `capacity_unit: bunch`.
- `marketChannelsToolEntries` is the tool authority; `sell_direct` resolves the channel,
  checks unit and accepted grade, computes `directSalePriceCents`, and settles via
  `settledLotPriceCents`.
- `IGNORED_SALE_PRICE_ARGS` and `CALLER_ATTESTATION_ARG_KEYS` keep caller price/grade aliases
  out of settlement.
- `florist_a/b/c` reach `florist_direct` and pay at the graded quote (Stage 2/4).

## Broken

1. **`flower_cull` unreachable for cull flower lots (H1).** `sell_direct` calls
   `lotConsumptionBlock` (`market-channels.ts:935`) before the grade gate; `UNSOUND_LOT_GRADES`
   contains the shared string `cull` (`food-safety.ts:561-571`), so every cull-stamped
   flower lot returns `UNSOUND_LOT` even though `flower_cull` accepts it. The named
   recovery tool `sample_lot` is an identity-sample tool that does not clear a grade
   (`markets-specialty.ts:632`, returns `UNKNOWN_PROGRAMME` without a programme id) — a
   dead end.
2. **Wrong-channel disposal side effect (M1).** Sending a cull lot to `florist_direct`
   runs `disposeRefusedLotForForcedSale` in the UNACCEPTED_GRADE branch
   (`market-channels.ts` around line 700), destroying the lot and posting 25 c/bunch,
   with no `enablingTool`. A rejection should leave cash/inventory unchanged and point at
   `sell_direct channel=flower_cull`.
3. **Observation enabling tool wrong (M2).** `observe-views.ts:1831` sets
   `enablingTool: 'sell_spot'` for every sellable lot, including bunches that `sell_spot`
   rejects.
