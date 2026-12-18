# Stage 8 — Settlement and evidence across a 365-day year

## Question

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Answer

**It is real, not cosmetic — but thin, unevenly calibrated, and unproven over a full year by any
committed artifact.**

### What is proven live

- **Cash:** `sell_product` posts a balanced `cash`/`crop_sales` entry through
  `markets.ts#sellFinishedGoodLot` → `markets.ts#sellSpotLot` → `ledger.ts#postLedgerEntry`. The
  probe's cash delta equals `outputKg × registerPrice` exactly (112,200c).
- **NAV:** the finished lot is inventory carried at `consumed source value + weaned premium +
  labour/energy/packaging` (`value-added-processing.ts:1047-1048`), which NAV sums; the sale
  converts it to cash at the register price, so profit `= register revenue − book cost`.
- **Buyer standing:** `recordBuyerSale(state,'elevator', revenue)` (`markets.ts:268-272`) moves the
  persisted elevator standing through `reputation.ts#recordSaleReputation`; the probe measured
  50 → 52.
- **Receivables:** none for this outlet (cash settlement); the deferred/specialty paths are separate.
- **Spoilage settlement:** the Night haircut and disposal post real, balanced entries
  (`losses`/`inventory`, then `losses`/`inventory`/`cash`), probed above.
- **The clock works across the year boundary:** expiry uses absolute ordinals
  `yearIndex * 365 + day` in `finishedGoodSaleGate` (`:636-638`), `advanceProcessingNight`
  (`:1202-1205`), `valueAddedAlerts` (`:2225-2237`) and `cropYearDeadline` (`:331-340`), so a batch
  produced late in year 0 still expires correctly in year 1.
- **The Night pass runs every Night:** `labor-system.ts#runNightDomainPasses` (`:520`) calls
  `advanceProcessingNight` (`:533`) on owner-only farms too.

### What a 365-day season would actually earn

From the probe's per-input-kg margins (before raw input) times capacity:

| line | margin/day before raw | capital | payback before raw |
|---|---|---|---|
| cheese | 7,800c | 9.0M | ~1,154 days |
| butter | **−10,350c** | 4.5M | never |
| canning | 100,800c | 3.2M | ~32 days |
| freezing | 247,500c | 5.6M | ~23 days |
| curing | 96,300c | 6.8M | ~71 days |
| bouquet | 448,640c | 1.8M | ~4 days |
| wreath | 197,400c | 1.5M | ~8 days |
| dried_flowers | 201,600c | 1.2M | ~6 days |

(Cheese payback is ~5,000 days once milk is charged at the probe's 50c/kg, not ~1,154.) Within one
365-day horizon, flower lines can repay capital many times; butter never can; cheese barely moves.
That is a calibration statement, not a claim that the farm overall is unprofitable.

### What is not proven

- There is **no committed 365-day artifact that exercises value-added processing**. The scripted
  reference year (`docs/reference/scripted-year-baseline.json`) and its 120 lens counterfactuals
  contain no value-added/finished-good/cheese/butter lens id (search of the lens registry), and the
  golden canary is 24 ticks. The only full-year evidence would be a season attempt, which this audit
  did not run.
- No full engine tick was executed for this audit (the operator forbade the test suite; the probe is
  a targeted dispatcher probe). Runtime claims are limited to the probe.

## Findings affecting the year

1. The butter line is value-destroying every day it runs ([02-lines.md](02-lines.md)).
2. The sale opportunity is pruned from observation, and the visible hint points at `sell_spot`
   ([01-orientation.md](01-orientation.md)).
3. Line capital cannot be recovered ([04-sale-tool.md](04-sale-tool.md)).
4. Quarantined inputs can be laundered into cash ([05-spoilage.md](05-spoilage.md)).
5. Disposal lags refusal by up to one Night ([05-spoilage.md](05-spoilage.md)).

## Recommended evidence to close the gap

- A lifecycle-driver/lens that builds one line, processes on day 1 and day 200, sells one lot in date,
  lets one expire, disposes it, and asserts the cash/NAV deltas on seed 1. That would also give the
  120-lens reference a value-added row, which it currently lacks.
- A calibration band per line in `validity/calibration.ts` fed by `PROCESSING_LINES`.
