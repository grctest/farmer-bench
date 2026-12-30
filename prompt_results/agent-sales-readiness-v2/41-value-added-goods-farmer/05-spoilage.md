# Spoilage

## Scope

Does `EXPIRED_PRODUCT` reject an out-of-date finished lot before any cash is posted, and what happens to the lot?

## What works

- `finishedGoodSaleGate` (`src/farmbench/engine/value-added-processing.ts:667-700`) blocks a `processed_*` lot when:
  - `batch.spoiled === true` → `EXPIRED_PRODUCT`;
  - `now >= producedYearIndex*365 + producedDay + effectiveShelfLifeDays(state, batch)` → `EXPIRED_PRODUCT`;
  - lineage is incomplete → `TRACEABILITY_INCOMPLETE`;
  - an inherited/source herd withdrawal is active → `WITHDRAWAL_ACTIVE`.
- Live callers: `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:201,255`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:916`), neighbour sale (`src/farmbench/engine/community.ts:432`), and the nightly limit-order executor (`src/farmbench/engine/market-system.ts:1793`). The gate therefore applies at every finished-good outlet.
- `advanceProcessingNight` (`value-added-processing.ts:1299-1410`) is called by the Night pass (`src/farmbench/engine/labor-system.ts:565`). For expired batches it marks `spoiled: true`, writes the lot down by `SHELF_LIFE_SPOILAGE_SHARE` (0.6) with a cash-neutral `losses`/`inventory` posting, and emits an id-keyed expiry notice with `enablingTool: dispose_expired_finished_good`.
- `disposeExpiredFinishedGood` (`value-added-processing.ts:1413-1491`) removes a spoiled finished lot and its batch, writes off the remaining book value, posts the 2,500 c `LOT_DISPOSAL_COST_CENTS` fee, and is exposed as `dispose_expired_finished_good` (`src/farmbench/tools/registry/value-added-processing.ts:326-348`).

Probe (`PROBE expired-path`): a cheese batch produced on day 2 with a 60-day shelf life was advanced to day 63. Both `sell_product` and `sell_direct` returned `EXPIRED_PRODUCT`; cash movement from both attempts was **0**. `batch.spoiled` was still false before the Night pass. After `advanceProcessingNight`, `batch.spoiled` became true and the lot value fell from 91,189 c to 36,476 c (60% write-down). `dispose_expired_finished_good` then returned `OK`, wrote off 36,476 c, charged 2,500 c, and removed the lot.

A quarantined raw milk lot was refused at processing with `UNSOUND_LOT` (`PROBE quarantine`), so a compromised input cannot be laundered into a finished lot.

## What is broken or missing

- **The spoilage refusal points at the wrong tool in `sell_direct`.** `market-channels.ts:922-928` returns `enablingTool: "get_food_safety_status"` for `EXPIRED_PRODUCT` (probe `expiredDirectData.enablingTool`). The actual lawful cure is `dispose_expired_finished_good`, which the Night notice already names.
- **`sell_product` returns no reason or enabling tool on refusal.** `markets.ts:1400-1402` returns only `{ product, quantity }` alongside `code: "EXPIRED_PRODUCT"` (probe `expiredSellProductCode`). An agent must guess the disposal tool.
- **Disposal before the Night write-off is refused.** At day 63 (before the Night pass in the staged probe) the sale gate already returns `EXPIRED_PRODUCT`, but `dispose_expired_finished_good` returns `PRECONDITION_FAILED` because `disposeExpiredFinishedGood` requires `batch.spoiled === true` (`value-added-processing.ts:1437`; probe `disposeBeforeNightCode: "PRECONDITION_FAILED"`). In a real ticked day the Night pass runs at day end, but an agent acting immediately after the sale refusal gets an unexplained refusal rather than "wait for the nightly spoilage pass".
- **Disposal is not offered for an expired-but-not-yet-spoiled batch** even though the sale gate calls it expired. A single expiry predicate should be shared by the disposal precheck and the sale gate so the agent can dispose at the same moment the sale is blocked.

## Evidence

- Source: `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (line 667), `#advanceProcessingNight` (line 1299), `#disposeExpiredFinishedGood` (line 1413), `SHELF_LIFE_SPOILAGE_SHARE` (line 299); `src/farmbench/tools/registry/markets.ts:255-264,1400-1402`; `src/farmbench/tools/registry/market-channels.ts:916-929`; `src/farmbench/engine/labor-system.ts:565`.
- Probe (`--seed 1`): `PROBE expired-path`, `PROBE quarantine` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **spoilage gate works** — expired lots are blocked before cash; the refusal guidance and pre-Night disposal edge are broken.

