# Stage 5 - Shelf life and spoilage

**Question:** do `SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot gate actually block an expired bouquet/wreath before cash is posted?

**Status: works, with a disposal-window gap and a forked readout gate.**

## Probe

```sh
bun probes/flower-probe.ts       # SEED=1, Night-spoiled case
bun probes/flower-probe2.ts      # SEED=1, expired-but-not-yet-spoiled case
```

Seed `1`. Observed:

- Process a bouquet on day 1 (shelf life 10, expiry day 11), then run the real `advanceProcessingNight` at day 12: finished lot value `206929 -> 82772` (exactly 60% haircut), batch `spoiled: true`; `sell_product` -> `EXPIRED_PRODUCT`; no cash posted (cash delta -1,876,929 is line capital 1,800,000 + processing 76,929 only).
- Day 12 **morning**, before the Night pass: `sell_product` -> `EXPIRED_PRODUCT`, `dispose_expired_finished_good` -> `PRECONDITION_FAILED` (batch is not `spoiled` yet), and `get_food_safety_status` reports `saleBlock: null` for the same lot.
- `dispose_expired_finished_good` after the Night pass removes the lot and posts the write-off plus the 2,500c disposal cost once (`postOnceKeyedLedgerEntry`, key `value-added-expired-disposal:<lotId>`).

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `SHELF_LIFE_SPOILAGE_SHARE` (`value-added-processing.ts:294`) | `advanceProcessingNight` (`:1196-1305`), `get_value_added_status` (`:205`, `:277`), `valueAddedObservation` (`observe-alerts.ts:2411`) |
| `advanceProcessingNight` (`:1196`) | `runNightDomainPasses` (`labor-system.ts:533`) on every Night tick, both owner-only and hired-labour paths (`:623-643`) |
| `finishedGoodSaleGate` (`:625`) | `sell_product` -> `sellFinishedGoodLot` (`markets.ts:185`, `:239`); `sell_direct` (`market-channels.ts:877`); `donate` (`community.ts:429`); `sell_specialty` (`markets-specialty.ts:963`); limit-fill gate (`market-system.ts:1612`) |
| `gradedLotSaleGate` (`:481`) / `gradedLotSettlementBlock` (`:527`) | `sell_product` (`markets.ts:186`, `:212`, `:1019`), `sell_direct` (`market-channels.ts:854`), `donate` (`community.ts:415`), `sell_spot` -> `sellSpotLot` (`markets.ts:994`), `settle_elevator` (`logistics.ts:1536`) |
| `disposeExpiredFinishedGood` (`:1308`) | `dispose_expired_finished_good` tool (`tools/registry/value-added-processing.ts:315-323`) |

## What works

- Shelf life is stamped at processing from the profile (+7 days when packaged) and is persisted on the batch, not re-derived from a caller label.
- The Night pass applies the 60% haircut once, posts a balanced cash-neutral `losses`/`inventory` write-down, and stamps `spoiled` so it cannot run twice.
- The sale gate blocks an expired batch before any cash or inventory move at `sell_product`, `sell_direct`, donation, specialty and the Night limit-fill gate.
- The post-harvest graded-lot gate (dated `-GRADED` lots) is enforced on the same outlets and at `sellSpotLot`/`settle_elevator`.
- Disposal is once-keyed and posts the standard disposal cost.

## What is broken / missing

1. **Disposal dead-end between the expiry gate and the Night stamp.** `finishedGoodSaleGate` calls a lot expired when `now >= produced + shelfLife`, but `disposeExpiredFinishedGood` requires `batch.spoiled` (`:1324`), which only the Night pass sets. On the expiry day before Night the agent can neither sell nor dispose (probe above).
2. **Forked finished-good gate in the readout.** `get_food_safety_status` uses `food-safety.ts#finishedGoodSaleBlock` (`:464-474`, caller `w3-read-tools.ts:466`), which knows only withdrawal and traceability - not batch expiry/spoilage and not the inherited `sourceWithdrawalUntilTick`. It reported `saleBlock: null` for a lot the sale refused.
3. **Two shelf-life clocks on one lot.** `advanceProcessingNight` ages the batch while `advanceStoredCropQuality` (agronomy Night, `crop-quality.ts:1275-1363`) ages the copied ornamental vase-life clock and can rewrite the finished grade. The batch readout and the effective grade can disagree.
4. **The expiry gate is day-granular but the write-down is Night-granular**, so the exact expiry day has a window where the lot is refused everywhere but still marked at full value (pre-haircut) in NAV.
5. **`settle_elevator` has no finished-good gate.** A `processed_*` lot placed at `storageStructureId: 'elevator'` reaches the generic zero-quote `INVALID_SALE` rather than a named `EXPIRED_PRODUCT`/hold refusal. It fails closed, but the reason is wrong and no enabling tool is named.

## Fix

- Derive expiry once (a shared `finishedGoodExpiryOrdinal`) and use it in the sale gate, the readout and `disposeExpiredFinishedGood`, so a lot that is unsellable because expired is also disposable before Night.
- Replace `finishedGoodSaleBlock` with a projection of `finishedGoodSaleGate` (or move the expiry/withdrawal checks into the shared food-safety helper) so the readout cannot disagree with settlement.
- Exclude `processed_*` from bunch vase-life decay, or reconcile the two clocks explicitly.
- Add the finished-good gate to `settle_elevator`, with a named code and enabling tool.
