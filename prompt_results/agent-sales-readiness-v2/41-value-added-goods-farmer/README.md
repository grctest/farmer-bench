# The value added goods farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: finished cheese, butter, canned and cured goods have published prices and spoilage rejection. The agent runs a processing line, lists the finished lot, sells in date for cash, and confirms an out-of-date lot is blocked with `EXPIRED_PRODUCT` rather than minting cash. Raw grain and livestock sales are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/marketing-channels.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/catalog-domains.md`.
- **source-verified** = definition + live-caller chain in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Partially ready.** Published line prices are loaded and reach the sale helper; batch spoilage is blocked with `EXPIRED_PRODUCT`; caller prices are ignored. Five gaps remain: graded-spoiled lots are mislabelled `RESIDUE_REJECTED`, no committed in-date/expired cash-delta scenario, no finished-lot shelf-life read, provisional price register, and a recently tightened batch dedup that can strand a raw-lot remainder.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Line profiles/yields/shelf lives readable (`get_value_added_status`, runtime-probed). |
| 2. Lines | [stage-2-lines.md](stage-2-lines.md) | `PROCESSING_LINES` live; dedup now blocks reprocessing a source lot. |
| 3. Price helper | [stage-3-price-helper.md](stage-3-price-helper.md) | Published price has live callers and settles the sale. |
| 4. Sale tool | [stage-4-sale-tool.md](stage-4-sale-tool.md) | `sell_product` posts cash; `sellFinishedGoodLot` is its private helper. |
| 5. Spoilage | [stage-5-spoilage.md](stage-5-spoilage.md) | Batch spoilage blocks; graded spoilage mislabelled. |
| 6. Caller price | [stage-6-caller-price.md](stage-6-caller-price.md) | Caller price rejected, source-verified. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Tool reachable; in-date/expired delta not yet committed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No finished-good reference scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 2 resolved/notes. |

## Cross-cutting facts (source-verified)

- Catalog: `PROCESSING_LINES` (`engine/value-added-processing.ts:44`) with 9 profiles (runtime-probed via `get_value_added_status`: cheese/butter/canning/freezing/curing/bouquet/wreath/dried_flowers).
- Price chain: `finishedGoodPriceCentsPerKg` (`:195`) → `markets.ts:125,669`, `market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`.
- Sale chain: `sell_product` (`markets.ts:654+`) → private `sellFinishedGoodLot` (`:111`) → `sellSpotLot` (`:181+`).
- Spoilage gate: `gradedLotSaleGate` (`value-added-processing.ts:332-340`) and batch `spoiled` flag (`markets.ts:144-148`).
