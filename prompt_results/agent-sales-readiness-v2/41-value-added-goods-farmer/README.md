# Prompt: The value added goods farmer

Runtime + source audit of `prompts/sales-prompts/41-value-added-goods-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Post-implementation verdict (2026-12-31)

All eleven audit findings (F-01 … F-11) are **implemented and verified**: butter is recalibrated to a positive margin, spoilage/traceability refusals share one `{ code, reason, enablingTool }` shape on `sell_product` and `sell_direct`, finished lots rank into `sales.saleableLots` with a dropped-lot counter and an `enablingTool`, `sell_product` honours a caller `lotId`, `TRACEABILITY_INCOMPLETE` is preserved, the `value_added_sale` lever exists, disposal agrees with the sale expiry boundary, the state invariant requires an owned line, the finished-goods docs live in `marketing-channels.md`/`crop-operations.md`/`crops.md`, non-flower finished goods stamp the profile grade and are documented as register-grade-blind, and the stale value-added tests are repaired. Fresh probe transcripts are `probes-current/probe-value-added.seed1.impl.out` and `probes-current/probe-grade.seed1.impl.out`; the exact commands and results are in [verification.md](verification.md). No finding remains partially implemented or blocked.

## Overall verdict

**Works end-to-end with calibration and agent-guidance defects.** The finished-good sale path is real, not cosmetic: `sellFinishedGoodLot` is reachable through `sell_product`, pays the engine register price into cash in date, ignores caller price marks, and `EXPIRED_PRODUCT` blocks an expired lot before any cash is posted.

- **Works:** `PROCESSING_LINES` (8 profiles) drives capital, capacity, yield, labour, energy, shelf life and sale price; `finishedGoodPriceCentsPerKg` has live callers in `sell_product`, `sell_direct`, status and observation; a seed-1 cheese run processed 100 kg milk into 11 kg cheese for 87,000 c and sold it for 93,500 c (8,500 c/kg register, cash +93,500 c, buyer standing 50→52); the expired lot at day 63 was refused by both `sell_product` and `sell_direct` with `EXPIRED_PRODUCT` and zero cash movement; caller-supplied `priceCentsPerKg`/`priceCents`/`unitPriceCents`/`grade` were echoed in `ignoredArgs` and ignored.
- **Broken / misleading:** the butter line is structurally unprofitable at published values (`−57.5 c` per input kg before raw milk); `sell_direct` labels an `EXPIRED_PRODUCT` refusal with `enablingTool: get_food_safety_status` (the read tool, not the disposal tool) and `sell_product` returns a bare code with no reason or enabling tool; the default seed-1 farm's `sales.saleableLots` slice (4 lots sorted by id) drops every `VAL-LOT-*` finished lot (probe: `["L-001"]`; unbounded: `L-001..L-004`), so the sale quote is only visible in the separate `valueAdded.finishedLots` block; `sell_product` silently ignores a caller `lotId` for finished goods; and `TRACEABILITY_INCOMPLETE` is misreported as `RESIDUE_REJECTED`.
- **Blocker:** a full fixed-seed 365-day dispatcher season was not completed. Measured engine cost was 1,472.6 ms/tick (20 ticks = 29.45 s), so 1,460 ticks is ≈ 35.8 minutes. The value-added lifecycle was exercised on fixed-seed staged states (day 1, day 2→63 expiry, plus NAV and standing reads) instead; the shortfall is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Evidence classes

- `source-verified` — file/symbol existence and live-caller chain traced in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes recorded in [verification.md](verification.md) and [07-probe.md](07-probe.md), with the executed script and transcript in `probes-current/`.

The existing `probes/` directory was left untouched; its container/order probe was not used because it decommissions the line before the processing stage. The executed probe is `probes-current/probe-value-added.seed1.ts` with output in `probes-current/probe-value-added.seed1.out`.

## Key evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 12 checked, 0 missing, 0 uncalled (live callers traced for each) |
| `PROCESSING_LINES` profiles loaded | 8 profiles; status publishes all 8 |
| `finishedGoodPriceCentsPerKg('processed_cheese')` | 8,500 c/kg |
| Seed-1 build cheese line | OK, cash −9,000,000 c, structure added, NAV unchanged |
| Seed-1 process 100 kg milk | OK, 11 kg cheese, cost 87,000 c, output value 91,189 c |
| Seed-1 sell_product in date | 93,500 c cash, price 8,500, ignored args echo, standing 50→52 |
| Seed-1 sell_direct in date | 9,435 c/kg (channel premium), 20,757 c gross, cash +20,658 c |
| Expired lot sale | `EXPIRED_PRODUCT` from both outlets, cash delta 0 |
| Night write-down | value 91,189 → 36,476 c (60% spoilage share); disposal 2,500 c |
| Full 365-day season | not completed (≈35.8 min tick-cost blocker) |

## Report contents

- [01-orientation.md](01-orientation.md) — observation and processing reads
- [02-lines.md](02-lines.md) — `PROCESSING_LINES` yields, costs, prices and shelf life
- [03-price-helper.md](03-price-helper.md) — `finishedGoodPriceCentsPerKg` live callers and settlement
- [04-sale-tool.md](04-sale-tool.md) — `sellFinishedGoodLot` exposure, reachability and cash posting
- [05-spoilage.md](05-spoilage.md) — `EXPIRED_PRODUCT` rejection before cash
- [06-caller-price.md](06-caller-price.md) — caller price rejection and ignored-argument reporting
- [07-probe.md](07-probe.md) — seed-1 in-date versus expired probe
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, NAV, buyer standing and season evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — symbols, callers and probe transcripts
- [probes-current/](probes-current/) — the executed fixed-seed probes: main value-added flow, NAV, grade and observation readouts

No tests, source files, catalogs, config or `lat.md/` documents were modified by the original audit. The implementation pass on 2026-12-31 modified the source, tests and `lat.md` sections listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and re-ran the fixed-seed probes; the new transcripts are `probes-current/probe-value-added.seed1.impl.out` and `probes-current/probe-grade.seed1.impl.out`.
