# Stage 12 - Profit, invariants and repeatability

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

- **Technical support: partially functional.** The quote -> book -> honour/penalty -> ledger -> standing -> observation loop exists and is internally consistent, but no production effect reaches the farm, the capacity readouts disagree, and two legal sequences can fail the Night invariants.
- **Economic viability: not viable.** A baling hire produces nothing saleable and consumes no capacity elsewhere; its only benefit is bounded contractor standing. Its direct NAV effect is strictly negative for every seed.
- **Full 365-day fixed-seed run: not verifiable** in this audit (no dispatcher probe authorized).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | 5 baling tools (hire, cancel, 2 market reads, machinery status) | orders 72 / 72.5 / 71.9 / 43 / foundation 136 | handlers | - | - | - | - | - | `src/farmbench/tools/registry/machinery/hire-contractor.ts` | source-verified |
| Reachable | hire/cancel | `M/A/E`, external labour | - | - | - | - | - | - | `hire-contractor.ts` line 206 | source-verified |
| Executed | hire | cash / capacity | - | posting, order, booking | Night settlement | ledger, scheduled, work orders | - | one posting | `coop-system.ts` lines 1138-1457 | source-verified |
| Effective | production | - | - | no feed/field/crew effect | - | - | - | - | `forage.ts#baleForage` unreachable from the hire | source-verified |
| Observable | - | - | - | - | - | - | quotes, bookings, windrows, `allowExternalLabor` | - | `observe-views.ts` lines 5431-5807 | source-verified |
| Settled | - | - | - | - | - | booking liability + cash | - | NAV neutral across settlement | `scoring.ts#outstandingObligationsCents` | source-verified |
| Durable | - | - | - | - | - | survives tick/year except BAL-01 | - | - | `invariants.ts#assertStateInvariants` | source-verified |
| Repeatable | second booking | new week | - | - | - | pool per week, standing persists, quotes recompute | - | - | `contractor-capacity.ts#contractorPoolCrewDays` | source-verified |
| Economical | 40 acres | any seed | - | - | - | - | - | 56,000 to 140,000 cents cost on a bookable week, 0 revenue | `contractor-capacity.ts#BASE_RATE_CENTS` | source-verified |

## Trace

### 1. Fixed-seed season reconciliation (analytical, no runtime)

All figures are deltas against the same opening; no absolute cash is assumed. 40-acre field (`F-001`), `crewDays = 4`. Quote values for the fixed seed come from Stage 3's source-derived table (RNG formula recomputed; not runtime-probed).

| Step | Cash | Booking liability | Feed/forage inventory | NAV change | Contractor standing |
|---|---|---|---|---|---|
| Immediate hire, week 0 @ 1,400 c/ac | -56,000 | 0 | 0 | -56,000 | +2 (50 -> 52) |
| Immediate hire, week 24 @ 2,710 c/ac | -108,400 | 0 | 0 | -108,400 | +2 |
| Book at week 21 @ 2,030 c/ac | 0 | +81,200 | 0 | -81,200 | 0 |
| Honour at Night | -81,200 | -81,200 | 0 | 0 | +2 |
| Cancel before Night | -20,300 | -81,200 | 0 | +60,900 | -3 |
| Let it expire (same 25%) | -20,300 | -81,200 | 0 | +60,900 | -3 |

No row has a positive NAV delta, and no row creates feed. The hire's quote, locked cost and penalty all reconcile to `round(rate x acres)` and `round(locked x 0.25)`.

### 2. Economic derivation for any seed

- Direct return: revenue 0, inventory 0, field effect 0; cost C = rate x acres with rate in [1,400, 3,500] c/acre. Profit = -C < 0.
- Only indirect benefit: +2 contractor standing. The allocation factor moves by 2/250 = 0.008 per 2 points, and the rate responds at most by `d(rate)/d(score) = 1400 * 3 * booked * (1 - physicalRemaining) / 250`. At the extreme booked = 1, physicalRemaining = 0.5 that is 8.4 c/acre per point (16.8 c/acre for 2 points); at 10% booked it is 1.5 c/acre per point (3 c/acre). Recovering a 56,000-cent hire therefore requires on the order of thousands of future contractor acres - far beyond one 365-day season - and the standing gain also has no NAV or score bucket of its own (`scoring.ts` values no reputation into NAV).
- Cancelling after booking dominates honouring for a recorded-only service unless 5 standing points are worth 75% of the locked cost: honour costs +100% of C for +2, cancel costs 25% of C for -3. At 40 acres base, the 5-point swing is priced at 42,000 cents.

One seed cannot prove this, and neither can the 1,400-cent reference rate; the argument above is the source-derived reason it holds generally.

### 3. Repeatability

- The pool reseeds every week from `(seed, yearIndex, service, weekIndex)` and is stateless (`contractor-capacity.ts` lines 142-163), so a repeat read is identical and a later week is a fresh draw.
- Standing persists across bookings and years and saturates at 100 (factor 1.2) or 0 (factor 0.8).
- Quote history is **not persisted**: quotes are recomputed from the seed, score and bookings. Determinism, not storage, makes history reproducible. No state records a past quote.
- A second booking in a later week works; the same-week immediate repeat sees the full pool again (BAL-09), and the 32-booking cap bounds retained windows.

### 4. Guard paths

| Guard | Source result |
|---|---|
| Peak starvation / 0% capacity | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` with a hint; `contractorRate` throws a pure `RangeError` at exactly 0. Not hit on the fixed seed (tightest 16.13%). |
| Wet swath | Not modelled by the hire; the owned forage path refuses severe moisture and prices wet bales (Stage 6). |
| Wrong phase | `PHASE_NOT_ALLOWED` at Night (`dispatcher.ts` lines 1178-1191). |
| Cancellation | 25% posted once, -3 standing, item removed, no phantom feed (Stage 7). |
| Phantom feed after cancel | None: no forage writer on the path. |
| Invariant crash | BAL-01 (land sale) and BAL-06 (booking-id reuse) are legal sequences that trip `assertStateInvariants`. |

### 5. Invariants

`assertStateInvariants` (`invariants.ts`) is the fail-fast gate at Night close: unique ids across notices, scheduled items and work orders (`1358-1444`), field references on work orders (`928-932`), cash equal to the ledger, and contractor booking shape (`invariants-extra.ts` lines 753-775). A baling booking made and settled within one tick passes these; the two sequences in BAL-01/BAL-06 do not.

### 6. Terminal state

A 365-day baling-only season has no engine path that ends the run early (bankruptcy is possible only through the cash cost or unrelated systems), so it should reach day 365 and score; but the dispatcher-level run was not executed, so this is **not verified**. The committed CB tests exercise tool-level states only.

## Findings

All 17 findings; the ones specific to this stage are BAL-01, BAL-02, BAL-05, BAL-06, BAL-09.

## Not re-probed

No 365-day run, no tool dispatch and no test execution was performed. Profit figures are source-derived arithmetic on the published formulas; runtime success is not claimed.
