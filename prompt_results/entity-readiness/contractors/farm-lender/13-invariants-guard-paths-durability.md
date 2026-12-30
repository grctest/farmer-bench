# 13 — Invariants, guard paths and 365-day durability

Verdict: **Partially functional**. The state invariants and guard paths mostly hold (filing, pledging, breach, release, wrong-phase, sale-with-lien), and year-boundary markers reset correctly. One input (`file_lender_package` with duplicate document names) corrupts state and trips the invariant hub, and two sale outlets bypass the lien guard.

## Evidence matrix

| Scenario | Expected | Result | Evidence |
|---|---|---|---|
| `file_lender_package` normal | valid markers, unique applications | passes `assertProgramsState` | source-verified |
| `file_lender_package` duplicate names | reject or dedupe | persists duplicates; `assertProgramsState` throws (`program application ... is invalid`) | source-verified; corroborated by direct handler call |
| `pledge_collateral` valid | markers/funds valid, invariants pass | yes | source-verified |
| `pledge_collateral` refusal | no mutation | yes | source-verified |
| `checkLenderCovenants` breach | fee, step-up, cure marker bound 1..365, year ≤ current | yes; cure day 313 within bounds | source-verified |
| `checkLenderCovenants` default | one default marker, no duplicate | yes (`covenant_default:<year>`) | source-verified |
| `checkLenderCovenants` clean year | clears new-debt/collateral markers, resets step-up | yes | source-verified |
| `recordLienRelease` | requires pledge + payoff (+ zero bound loan) | yes | source-verified |
| Sale with lien at primary outlets | `SALE_REQUIRES_LIEN_RELEASE` | yes | source-verified |
| Sale with lien at `settle_negotiated_sale` / `trade_with_neighbour` | should block | **does not block** | source-verified (High) |
| Wrong-phase calls | `PHASE_NOT_ALLOWED` | enforced by `isToolAvailableInPhase` / dispatcher; credit tools declare `M/A/E` | source-verified |
| Before filing / no exposure | no waiver fees | `covenantsNight` gates `checkLenderCovenants` on debt or a filed package | source-verified |
| Year boundary | day 1 clears `lender_consent:new_debt` and `capex_cents`; year-keyed limit/spread/filed-day do not leak | yes | source-verified |
| Day 275 rollover on incomplete | freeze line at `min(line, debt)` + notice | yes | source-verified |
| Day 275 rollover on clean complete year | restore `operating_line_pre_freeze` | code present; not runtime-probed | source-verified |
| `runTick` invariants | `assertStateInvariants` after each tick | yes (tick.ts) | source-verified |
| 365-day terminal state | no harness fault | **not verified** (no probe) | not re-probed |

## Trace

- **Invariant hub.** `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) runs per tick and per accepted tool call; it reaches `assertProgramsState` (`invariants-extra.ts:2271`), which enforces:
  - every application string is non-empty and unique;
  - covenant markers have a valid year (0..current) and optional cure day in 1..365.
  This is why the duplicate-document path throws.
- **Guard paths.**
  - `recordLienRelease` throws unless `isCollateralPledged` and `hasLienPayoff`.
  - `release_lien` also refuses while a bound term loan balance > 0.
  - `pay_off_lien` refuses when not pledged and handles bound vs operating-line debt separately.
  - `clear_supplier_hold` requires a paid/existing reinstatement and explicit `all:true` when clearing all.
  - `request_credit` rejects a second pending disbursement by product and a second approved request per year.
- **Phase.** `isToolAvailableInPhase` normalizes phase codes; all credit tools are `M/A/E` except the read/query tools which are `*`; a night-phase call is refused by the dispatcher.
- **Scheduler/Night.** `covenantsNight` runs the covenant check only with exposure and always runs rollover. `interestAccrualNight` handles disbursements and Night cash draws; the Night draw respects the persisted limit + headroom.
- **Year boundary.** Day 1 `covenantsNight` clears `lender_consent:new_debt` and resets `capex_cents` to 0. Year-keyed funds keys (`lender_line_limit:<year>:cents`, etc.) are naturally scoped. `COVENANT_BREACH_PREFIX`, `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX`, `COVENANT_DEFAULT_PREFIX` are year-scoped.

## Durability notes

- **`no_new_debt` breach lifetime** (Medium): after a waiver, the marker that produced the breach is removed; the next night no longer evaluates the covenant as breached, so the step-up resets and the breach never reaches default. This weakens the 7-day cure window.
- **`no_collateral_sale_without_consent`** (Medium): never breaches because nothing writes its marker.
- **Operating line at day 275**: the rollover runs without an exposure gate, so a farm that never engaged the lender has `operatingLineCents` set to 0 on day 275 (frozen at 0 debt). It is observable (`NOTICE-LINE-FROZEN`), but it is a silent consequence for non-borrowers. Treat as design or add an exposure gate.
- **No runtime durability claim**: no 365-day dispatcher run was executed; the day-365 boundary and terminal state are source-verified only.
