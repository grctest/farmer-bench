# Settlement and evidence

## Scope

Does a fixed-seed year show the finished-good value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What repeats on seed 1

- **Cash:** the in-date `sell_product` settled 93,500 c to `cash` (11 kg × 8,500 c/kg) and the ledger balance matched `finance.cashCents`; the `sell_direct` path settled 20,658 c net after 99 c labour. This is a real ledger posting through `sellSpotLot` and `recordBuyerSale`, not a notice (`src/farmbench/tools/registry/markets.ts:275-305`, `src/farmbench/tools/registry/market-channels.ts:1350-1400`).
- **Buyer standing:** the finished-good `sell_product` moved the elevator counterparty standing 50 → 52 via `recordBuyerSale`. `getBuyerStanding` is the same authority read by the observation and negotiation paths (`src/farmbench/engine/buyer-standing.ts`).
- **NAV:** `navSnapshot` on the seed-1 run was 22,137,700 c before and after `build_processing_line`; the capital became a NAV-bearing structure rather than an expense. Processing left NAV unchanged because the raw inventory value transfers into the finished lot ([probes-current/probe-nav.seed1.out](probes-current/probe-nav.seed1.out)). No finished-good sale creates a receivable; the path is cash only.
- **Inventory:** the raw lot is decremented by `consumeInventoryQuantity`; the finished lot is minted with `processedFromLotId` provenance and removed on sale (`src/farmbench/engine/value-added-processing.ts:1160-1210`; probe `PROBE process-batch`, `PROBE sell-product-in-date`).
- **Nightly shelf-life:** `advanceProcessingNight` is wired into the Night pass (`src/farmbench/engine/labor-system.ts:565`) and the probe showed the 60% write-down and spoil transition.

## Full 365-day season status

A full 1,460-tick fixed-seed dispatcher season was **not completed** in this pass because of engine tick cost. Measured on the current tree:

- 20 ticks (`endPhase` on `createRun({ seed: '1' })`) took 29,452 ms → 1,472.6 ms/tick.
- 1,460 ticks ≈ 35.8 minutes.

This matches the prior prompt-40 measurement (~30–37 min). The audit instead exercised fixed-seed staged states at day 1, day 2 → day 63 (expiry) plus a 20-tick timing run, and verified the engine functions the Night pass calls directly. The macro question — whether a 365-day season produces a profit from finished goods — therefore has a **provisional, not full-season** answer:

- The **cheese line** is economically positive at the published numbers: 11 kg from 100 kg milk, value 91,189 c, sale 93,500 c → 2,311 c gross margin per 100 kg input before capital recovery. At the 120 kg/day capacity that is ~2,773 c/day; it would take ~3,245 production days to recover the 9,000,000 c capital, so the line is profitable per batch but not repaid in one season (the structure remains on NAV).
- The **butter line** is structurally negative before raw input (`−57.5 c` per input kg, `PROBE line-economics`), so no amount of volume can make it profitable.
- **Seed-1 reachability:** the opening farm has no dairy herd or parlor and starts with 10,000,000 c; the cheese line consumes 9,000,000 c. The agent must first buy a dairy herd/parlor (or use a produce/meat line) before a milk-based loop can run. That is a prerequisite, not a broken settlement.

## What is missing for a season-level verdict

- **Full-year dispatcher run** (blocked by tick cost above), which would measure actual seasonal cash, `receivables`, NAV and standing trajectory with a planted crop or purchased herd supplying the raw lot.
- **Standalone season-scale bookkeeping check**: the probe staged one batch per day; a full-year run should confirm the per-day capacity and shelf-life interactions across the year boundary and the terminal NAV mark.
- **Calibration test for line margins**: no test asserts that each `PROCESSING_LINES` profile has positive margin after variable cost and expected raw-input price; butter would fail such a test today.

## Evidence

- Source: `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (line 1299), `#disposeExpiredFinishedGood` (line 1413), `#processValueAddedBatch` (line 945); `src/farmbench/engine/labor-system.ts:565`; `src/farmbench/engine/facade.ts#navSnapshot` (line 409).
- Probe (`--seed 1`): the full transcript in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out); `endPhase` timing in `/tmp/measure-ticks.ts` (20 ticks, 29,452 ms, 1,472.6 ms/tick).
- `lat.md/crop-operations.md#Value-added processing` (the implemented doc; `lat.md/marketing-channels.md` has no finished-good section) and `lat.md/finance-night.md` line 61 for the nightly gate.

## Status

- Evidence class: `source-verified` and `runtime-probed` (staged year boundary)
- Outcome: **value is real, full 365-day season not verified** due to the disclosed tick-cost blocker; the per-batch settlement is confirmed and the cheese line is marginally profitable while butter is not.

