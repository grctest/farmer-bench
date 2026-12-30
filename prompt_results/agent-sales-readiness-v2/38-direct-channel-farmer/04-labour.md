# Stage 4 — Labour

Is `directLabourCostCents` deducted as a real cost of packing and delivery?

## Live caller chain

- `src/farmbench/engine/direct-channels.ts#directLabourCostCents` (line 129)
  returns `round(minutesPerUnit * quantity * hourlyCents / 60)` and defaults
  `hourlyCents` to `DIRECT_LABOUR_CENTS_PER_HOUR` (1,800 ¢/h, line 7).
- The crop path computes it inside `sell_direct` at
  `src/farmbench/tools/registry/market-channels.ts:1360` from the channel's
  `labour_minutes_per_unit` and the requested `quantity`.
- It is a **cash gate**: if `labourCents > working.finance.cashCents` the sale is
  refused with `INSUFFICIENT_FUNDS` (lines 1361-1369).
- It is **posted to the books**: a `postLedgerEntry` with `labor` debit / `cash`
  credit (lines 1373-1397) and `finance.cashCents` is reset from the ledger
  balance. The livestock branch does the same (lines 1076-1121).

## Runtime evidence (seed 1)

100 bu corn at 1.5 min/unit at 1,800 ¢/h:

| Measure | Value |
|---|---|
| `labourCents` | `round(1.5 × 100 × 1800 / 60) = 4,500` |
| `revenueCents` (gross cash credited) | 51,100 |
| cash delta | `+46,600 = 51,100 − 4,500` |

Probe (`probe-direct-channels.seed1.ts`, label `sale_100bu`):

```json
{"code":"OK","revenueCents":51100,"labourCents":4500,
 "cashDelta":46600,"remainingCapacity":500}
```

The labour cost is therefore a real, ledger-backed cash deduction, not a notice
or advisory.

## What is broken or missing

### 1. Labour gate cannot be reached without a real cash position (no defect, note)

The `INSUFFICIENT_FUNDS` gate reads `working.finance.cashCents`. A probe that
patched `finance.cashCents` alone tripped the ledger invariant
(`INVARIANT_VIOLATION`, "ledger cash must equal the finance cash balance") before
the gate could run, so the insufficient-cash path is `source-verified` only
(`market-channels.ts:1361`). It is a live gate on the same value that is posted
from the ledger, so it should bind in a real run.

### 2. Labour minutes are not charged per channel unit for non-bushel lots (LOW)

The crop path computes `directLabourCostCents(labourMinutes, quantity)` using the
**lot quantity**, not the unit-converted `channelQuantity` used for the capacity
gate (line 1017-1030). For a channel that declares `capacity_unit: 'lb'` while
the lot is bushels (or vice versa) the capacity and labour bases disagree.
For the shipped sunflower `unit_by_crop: {sunflower: 'lb'}`, the lot itself is
stored in lb, so both agree; this is a latent inconsistency for a cross-unit
lot.

**Fix.** Pass `channelQuantity` to `directLabourCostCents` at line 1360 (the
livestock branch already does) so the packing cost follows the same canonical
channel unit as the cap.

### 3. Labour is not posted for the `processed_*` finished-goods path? (verified — it is)

The finished-good path shares the same `labourCents` computation at line 1360
and the same ledger posting; no gap found.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `directLabourCostCents` has a live caller in `sell_direct` | `source-verified` (`market-channels.ts:1360`) | pass |
| Labour cost is debited to `labor` and credited to `cash` | `source-verified` (`market-channels.ts:1373-1397`) + `runtime-probed` | pass |
| Cash delta equals gross revenue minus labour | `runtime-probed` (51,100 − 4,500 = 46,600) | pass |
| Insufficient cash refuses the sale | `source-verified` (`market-channels.ts:1361`) | pass |
| Labour quantity uses the channel unit | `source-verified` (`quantity` vs `channelQuantity`) | **fail (latent)** |

