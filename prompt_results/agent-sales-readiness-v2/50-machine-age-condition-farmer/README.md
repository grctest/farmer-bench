# Prompt: The machine-age-condition farmer

Audit of `prompts/sales-prompts/50-machine-age-condition-farmer.md` — does engine
hours stand in for machine age, does a stable full-condition value survive hours,
and does repairing a used machine actually compound scored NAV? Re-derived from the
current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes, then
fixed and re-verified on 2026-12-31.

## Verdict after implementation (2026-12-31)

**All flagged defects are fixed and verified.** A dealer repair is now
NAV-neutral (cash charge equals the recorded uplift; `netNavCents === 0`), the
dead legacy auction age constants are removed in favour of the single
`APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT` authority, every owned/leased machine
carries an acquisition date so calendar age (not a double-counted hours proxy)
prices resale and auction, and `buildObservation` exposes `condition`,
`engineHours`, `fullConditionValueCents`, `estimatedAgeYears` and
`saleQuoteCents` per machine. Opening-fleet disposals book a non-zero equipment
basis and post the disposal loss. `sell_machine` keeps engine authority and
ignores/echoes caller price labels. The one remaining limitation is the
full 365-day fixed-seed season run, which is environment-budget-limited
(~2.8 s/day ⇒ ~17 min) and is documented as Blocked in
[findings-and-fixes.md](findings-and-fixes.md); a bounded 5-day clock probe and
year-4 calendar-age probes are recorded instead.

## Original audit verdict (2026-12-29)

**Works with high-severity defects.** The age/condition value flow is live and
reachable end to end: `get_machinery_status` exposes condition, engine hours,
`fullConditionValueCents`, `saleQuoteCents` and `estimatedAgeYears`;
`repair_machine` mutates condition and recomputes `resaleValueCents` from the
stable full-condition basis; `collectRawSums` prices the machinery NAV bucket from
that live `resaleValueCents` (not purchase cost); and `sell_machine` settles on an
engine-derived quote while rejecting caller prices.

The suspected "decorative seam" is **refuted**: NAV does not use stale book value,
and repairs do change scored NAV. What is wrong is the **sign and size** of that
change and the reachability of the calendar-age branch:

- **Repairs compound NAV positively by design (High).** A dealer repair is charged
  at `current_resale × gain%`, but the NAV uplift is `full_basis × gain%`. On
  `utility_tractor_75` (condition 65), a 35-point repair cost 118,125c and lifted
  NAV by 181,731c — **+63,606c of free scored NAV** with no revenue. `lat.md`
  claims the opposite ("repairing a low-condition machine cannot compound NAV").
- **`AUCTION_AGE_DEPRECIATION_PER_YEAR` has no live caller (High).** The published
  0.04/yr constant is dead; the live age curve is a hard-coded `0.05`/yr inside
  `appraisalResaleCents`.
- **Calendar age is unreachable for almost every machine (Medium).** Only
  `bulk_tank` is stamped with `acquisitionYearIndex`/`acquisitionDay` on buy or
  lease; the entire opening fleet has no stamp, so `machineAgeYearsAt` always
  falls back to the hours proxy.
- **Direct sale and auction price the same hours differently (Medium).** The
  `sell_machine` path routes the hours proxy into `ageYears`, so a high-hour
  machine is charged both wear (0.6) and aging (0.25) from the same hours;
  `auctionRealisedGrossCents` deliberately zeroes age when unstamped.
- **Orientation hides the inputs (Medium).** `sales.assetSales.machines` exposes
  only `quoteCents` and `bookCents`; condition, engine hours, full-condition value
  and age exist only in a separate `get_machinery_status` call.
- **Opening-fleet disposal books all proceeds as gain (Medium).** No opening
  machine has an `equipment` ledger balance, so `machineBookValueCents` caps book
  at 0.

## Evidence summary

| Stage | Check | Result | Class |
|---|---|---|---|
| 1 | `buildObservation` surfaces machine condition/hours/full value | **Fail** — only `quoteCents`/`bookCents`; no `engineHours` key in payload | runtime-probed (seed 1) |
| 1 | `get_machinery_status` surfaces the age/condition inputs | Pass | runtime-probed (seed 1) |
| 2 | `machineAgeYears` has live callers | Pass — `realisticResaleValueCents` + `machineAgeYearsAt` fallback | source-verified |
| 2 | `machineAgeYearsAt` calendar branch reachable | **Fail** — only `bulk_tank` is stamped; opening fleet unstamped | runtime-probed (seed 1) |
| 2 | Hours treated as age in direct sale | Pass, but double-charges hours (wear + aging) | runtime-probed (seed 1) |
| 3 | `AUCTION_AGE_DEPRECIATION_PER_YEAR` drives settlement | **Fail** — zero callers | source-verified |
| 3 | Age lowers a stamped machine's quote | Pass — 1,140,000c at age 0 → 712,500c at age 3 | runtime-probed (pure helper) |
| 4 | `fullConditionValueCents` stable across a condition change | Pass — 2,769,231c before and after repair | runtime-probed (seed 1) |
| 4 | `USED_MACHINE_CONDITION` live on the used baseline | Live in `buy_machine`, gated by tier certification | runtime-probed (seed 1) |
| 5 | Repair improves condition and condition-scaled resale | Pass — 337,500c → 441,346c | runtime-probed (seed 1) |
| 5 | Repair is NAV-neutral (per `lat.md`) | **Fail** — +36,346c / +63,606c NAV, cost < uplift | runtime-probed (seed 1) |
| 6 | `collectRawSums` uses condition-scaled value, not book | Pass — sums live `machine.resaleValueCents` | source-verified + runtime-probed |
| 7 | Sale quote is engine-derived; caller price rejected | Pass — `ignoredArgs:['priceCents']`, proceeds 421,500c | runtime-probed (seed 1) |
| 7 | Sale settles cash, removes machine, moves NAV | Pass — cash +421,500c, machinery −450,000c, NAV −28,500c | runtime-probed (seed 1) |
| 8 | Value lands in cash / NAV immediately | Pass | runtime-probed (seed 1) |
| 8 | Buyer standing effect | None — dealer paths are standing-neutral | source-verified |
| 8 | Full 365-day fixed-seed season | **Gap** — a 30-day `end_phase` sleep exceeded 60s before kill | blocker |

## Report contents

- [verification.md](verification.md) — anchors, live-caller chains, probe inventory
- [stage-1-orientation.md](stage-1-orientation.md) — observation vs. the machinery status tool
- [stage-2-age-proxy.md](stage-2-age-proxy.md) — `machineAgeYears` and `machineAgeYearsAt`
- [stage-3-depreciation.md](stage-3-depreciation.md) — age depreciation on settlement
- [stage-4-condition-baseline.md](stage-4-condition-baseline.md) — `fullConditionValueCents` and `USED_MACHINE_CONDITION`
- [stage-5-repair-effect.md](stage-5-repair-effect.md) — what a repair does to condition, resale and NAV
- [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) — `collectRawSums` machinery bucket
- [stage-7-sale-settlement.md](stage-7-sale-settlement.md) — engine quote, forged price, settlement
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) — cash/NAV/standing and the season gap
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- `probes/` — `probe-age-condition.seed1.ts` and `probe-age-condition.seed1.out`

## Method

- Read `README.md` and the non-test `lat.md` docs (`machinery-labor.md`,
  `scoring.md`, `validity.md`) before tracing code.
- Traced every prompt-named symbol to a live caller in `src/`.
- Ran fixed-seed `--seed 1` dispatcher probes through `createRun`/`createSession`/
  `invokeTool` (no model provider). Probes were capped at day-1 state plus pure
  helper checks; a single 30-day `end_phase` sleep was started and killed after
  ~60s, so no 365-day season claim is made.
