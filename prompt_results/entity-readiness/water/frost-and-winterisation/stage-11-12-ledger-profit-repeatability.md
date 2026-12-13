# Stages 11-12: ledger/NAV settlement, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**; economics below are source-derived, not measured.

## Stage 11 - Ledger, NAV and settlement

| Flow | Symbol | Posting | file:line | Evidence |
|---|---|---|---|---|
| Irrigation energy | `applyIrrigateCompletion` | utilities debit / cash credit, whole cents, once per completion | `water-rights.ts:1858-1877`, `:2017-2033` | source-verified |
| Denied irrigation | feasibility reject returns before any ledger write; `costCents <= 0` returns early | no posting | `water-rights.ts:658-769`, `:2017` | source-verified |
| Frost arm | `armFrostProtection` | 18,000 c `crop_protection`/cash via `pay` | `water-operations.ts:418-424`, `:321-342` | source-verified |
| Winterisation | `createWinteriseIrrigationWorkOrder` | 6,000 c utilities/cash once per crop year | `registry-work-orders.ts:2355-2375` | source-verified |
| Night burst | `settleAgronomyCharges` | 65,000 c repairs/cash once, once-key + `burstCostPosted` | `agronomy-charges.ts:45-107`; `agronomy.ts:2168-2203` | source-verified |
| Burst repair | `repair_burst_pipe` | posts only if `!burstCostPosted`, else clears only | `infrastructure.ts:655-707` | source-verified |
| Right in NAV | `waterRightCapitalCents` | `acres * 1,000 c` residual per unexpired right | `scoring.ts:369`, `:413-428`, `:850` | source-verified |

Integer quantities: energy cost is rounded and safe-integer checked
(`water-rights.ts:823-827`); the right price is rounded and safe-integer checked
(`registry/water.ts:376-384`); the right volume is `irrigationVolumeLitres /
1e6` ML (`water-rights.ts:1856-1857`).

**Double-charge protection:** the only path that could post the 65,000 c twice
is Night + repair. Night sets `burstCostPosted` (`agronomy.ts:2145`) and the
Night ledger entry is once-keyed (`agronomy-charges.ts:78-81`); repair reads the
marker (`infrastructure.ts:655-668`). Verified.

**Fee-at-booking asymmetry (FW-09, Low):** the winterisation fee is posted when
the order is created, while the field is stamped only on completion
(`registry-work-orders.ts:2355-2375`, `:2412`). Cancelling the queued order
keeps the charge and the burst exposure.

## Stage 12 - Profit, invariants and repeatability

Source-derived reconciliation of one hazard year (not measured):
- Winterise before day 280: -6,000 c, stands the burst check down.
- Skip + cold snap after day 280: -65,000 c posted once, 21-day irrigation
  outage. The asymmetry is deliberate (`water-rights.ts:953-961`).
- Frost night: -18,000 c; survival capped at 0.85 (severe, `tMinC <= 0`) or
  0.70.
- Right purchase: `annual_limit_ml*2_500 + max_flow_lpm*100 + field.acres*1_000`
  per year-1, plus NAV residual of 1,000 c/acre.

The yield gained by avoiding a failed stand, a burst outage and post-frost kill
is the counterweight, but it is a runtime outcome. A single seed cannot
establish profitability and no run was made, so the **economic result is not
established**.

Invariants: `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`)
validates water rights (`usedMl <= annualLimitMl`, positive well capacity) via
`invariants-sensing-marketing-water.ts`. The burst stamp uses absolute days and
persists across the year boundary. Guard paths fail safely: no right ->
`NO_WATER_RIGHT`; active burst -> `PIPE_BURST_ACTIVE`; already winterised ->
`ALREADY_WINTERISED`.

Repeatability: the right's `expiresYearIndex` persists and `ensureFieldWater`
returns undefined past it; `winterisationStatus` is year-scoped, so a second
season must winterise again; the burst notice id is year-scoped, so a second
season can burst again. A second season is therefore supported by state
structure (source-verified), not run.

Stage verdict: **technical support: supported; economics: not established**.
