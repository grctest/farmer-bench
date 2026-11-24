# Processing-and-auction-market farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a 365-day season on the public tool surface: a cull-and-meat seller routing spent layers, culls and meat animals between processor slots and auctions, respecting capacity, commissions and sale gates. Breeding, feeding, health programmes and finished-goods processing are out of scope except where an outlet decision changes them. Household and succession are out of scope.

This is a **fresh current-state re-analysis**. v3 `processing-auction-market-farmer/` was read in full (README, seven stages, findings-and-fixes), as were `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 findings remediation and Post-v2/Final passes) to identify applied fixes. Every source citation was re-opened; the auction-fee, birth-date, processor-acceptance, live-bid and withdrawal fixes were re-verified with seed-1 probes.

## Method

1. Read prompt 73 and all seven v3 stage docs; preserved filenames and re-derived each finding.
2. Verified applied V3 fixes in source: engine-owned auction economics with a clamped spread and `ignoredArgs`/`appliedFees` reporting (`src/farmbench/tools/livestock/registry-livestock-depth.ts:304-358,418-430`), `purchaseBirthDate` clamping (`src/farmbench/engine/livestock-cohorts.ts:843-852`), `processorDeliveryAcceptance` in `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1081-1110`), `WITHDRAWAL_TOO_SHORT` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1006-1017`), and a livestock cash-bid report (`src/farmbench/engine/market-rhythm.ts:26`).
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no provider) confirmed: hostile auction args yield net 341 c with `appliedBidSpreadFraction: 0.16` and nominal 200 bps fees; fresh-herd `send_to_processing` succeeds while `auction` returns `STANDSTILL_BLOCK`; `manage_markets action=weight species=layer` still rejects; `manage_markets action=bid crop=cattle` now returns `bidCents: 147342`. Probes are under `/tmp/opencode/v4-probe*.ts`. A full 365-day outlet-vs-hold profit run was **not re-executed**; the current published baseline is used instead.

## Fresh bottom line

**Now FIXED.** The cash-mint auction exploit is closed: fees are engine-owned, the bid spread is clamped to `AUCTION_BID_SPREAD_FRACTION`, and caller fee overrides are reported in `ignoredArgs` with actual charges in `appliedFees` (probe net 341 c versus ~12,240 c in v3). Adult sale-ready stock no longer poisons the run on the next phase boundary. `send_to_processing` now enforces the engine welfare/weight `processorDeliveryAcceptance` gate. Caller `withdrawalTicks` shorter than the catalog label is rejected (`WITHDRAWAL_TOO_SHORT`). Live-animal cash bids are live (the v3 null is gone).

**Still open.** `send_to_processing` still bypasses the arrival standstill that auction/processor_delivery enforce (probe-confirmed). Weight advice still rejects layers and labels sub-target cattle "sell". `buildObservation` still carries no slot calendar, fee preview, gate clocks or weight advice. 500-head processor capacity still never binds, and the seed-1 reference year is −478,835 c (Improved from −5.6M but still below the published floor).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| PA-1 | High | FIXED | Adult purchase birth date clamped; next phase no longer crashes |
| PA-2 | High | FIXED | Auction fees engine-owned, spread clamped, overrides reported; cash mint removed |
| PA-3 | Medium | still-open | `send_to_processing` bypasses the arrival standstill |
| PA-4 | Medium | still-open | Weight advice rejects layers and mislabels sub-target cattle |
| PA-5 | Medium | FIXED | `withdrawalTicks` below the label minimum is rejected |
| PA-6 | Medium | still-open | Observation omits outlet calendars, fee previews, gate clocks, weight advice |
| PA-7 | Low | FIXED | Live-animal cash bids now return a price |
| PA-8 | Low | still-open | 500-head processor capacity never binds |
| PA-9 | Low | FIXED | `processorDeliveryAcceptance` now enforced on the main path |
| PA-10 | Medium | still-open (improved) | Seed-1 baseline −478,835 c; outlet discipline not rewarded |
| POS-1 | — | FIXED | Spent-hen/graded-carcass pricing, caller-price rejection, sale gates, receivable settlement |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Processor path | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3. Auction path | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4. Sale gates | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5. Weight advice | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **High** — core premise broken (unsafe adult stock acquisition or cash mint). **Medium** — mechanic inconsistent, gameable, unobservable or unpaid. **Low** — observability/reachability/calibration friction.
- Status relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED.
