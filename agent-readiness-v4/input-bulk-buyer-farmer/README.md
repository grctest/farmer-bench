# Input bulk-buyer farmer — agentic readiness audit (v4)

## Scope

Whether a procurement-timer strategy — watch macro input prices, buy fuel/fertilizer/chemicals in bulk within stock caps, keep the yard tank and sheds full through shocks — is exposed, reachable, and functional end to end over one fixed-seed 365-day season through the public tool surface. Application rates, grain marketing, and livestock are out of scope.

This is a current-state re-analysis of prompt 65. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/input-bulk-buyer-farmer/` is the sole prior audit (13 findings: 12 NEW, 1 still-open). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted to identify post-v3 fixes; every finding was then re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all 13 findings by opening the cited `src/...` files. Current line numbers are used; `buildObservation` has since been split into `src/farmbench/engine/observe-views.ts`, and `get_input_market` moved to `src/farmbench/tools/registry/markets.ts:1208`.
3. Light fixed-seed probes under `/tmp/opencode` with `./node_modules/.bin/bun`: `get_input_market` still returned caller-echo `{available:50, discountCents:250}`. Other findings are **source-verified, runtime not re-probed** (no 1,460-tick three-policy NAV comparison was re-run). No live model provider was used.

## Fresh bottom line

**One partial fix landed; the rest remain open.** F-05 (`FUEL_TANK_RESERVE_L` unused) is now FIXED-with-residual: the constant has production callers in `src/farmbench/engine/machinery-system.ts:247-259` (dry-tank detection) and is surfaced as `fuelReserveL` in `src/farmbench/tools/registry/machinery-logistics.ts:311,440`. It is no longer dead code, but it is reinterpreted as "unreachable pickup dregs" (the last 5 L may be spent to finish a phase) rather than the protective burn cap the v3 fix asked for — so the reserve-floor behavior itself is only partially implemented.

Everything else is unchanged: bulk procurement still books real fills, tiers, and settlement, but the economic edge is inert. Supply shocks remain `realism_v1`-only (`systems.ts:81`) and yard bulk fuel still uses fixed `DIESEL_PRICE_CENTS_PER_L=120` + `FUEL_DELIVERY_FEE_CENTS_PER_L=15` (`machinery.ts:742-744`, `machinery-logistics.ts:534`) with no macro/shock pricing. The energy beta is still dead (no `energyMovePct` passed at `input-market.ts:629-633`), there is still no inventory carrying cost, bulk orders are still prepaid and absent from `PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:46-50`), and `get_input_market` is still a caller-argument calculator (probe-confirmed). The reference baseline was regenerated (seed 1 now `profitCents:-478835`, unprofitable; seed 2 profitable), but timing still cannot change NAV by any modeled mechanism. No finding is REGRESSED or NEW.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-13 | Critical | still-open | No mechanism makes bulk timing affect NAV; no profitability floor; seed 1 unprofitable. |
| F-01 | High | still-open | `get_input_market` is a caller-argument calculator, not a state-grounded observation (probe-confirmed). |
| F-04 | High | still-open | Yard bulk fuel bypasses macro/shock pricing (fixed 120c+15c/L). |
| F-09 | High | still-open | Supply shocks gated behind `realism_v1`; absent from standard scoring runs. |
| F-10 | High | still-open | No carrying cost for held input/diesel inventory. |
| F-02 | Medium | still-open | `buildObservation` has no input-price/stock/macro/shock block. |
| F-03 | Medium | still-open | Energy leg of macro coupling is always zero (`energyMovePct` never passed). |
| F-05 | Medium | FIXED (residual) | `FUEL_TANK_RESERVE_L` now has callers; floor reinterpreted as pickup dregs, not a burn cap. |
| F-07 | Medium | still-open | Chemical/fuel suppliers carry no bulk-discount tiers. |
| F-11 | Medium | still-open | Bulk buys prepaid; excluded from `PAYABLE_SCHEDULED_KINDS`. |
| F-06 | Low | still-open | Yard-fuel funds check uses undiscounted gross. |
| F-08 | Low | still-open | Bulk thresholds trivial versus stock caps; caps never bind. |
| F-12 | Low | still-open | `inputOrdersInTransitCents` still has no caller. |

## Document map

- `stage-1-orientation.md` — prices, stock, macro signals.
- `stage-2-macro-pricing.md` — macro-adjusted quotes and movement.
- `stage-3-bulk-fuel.md` — tiers, tank capacity, reserve floor, delivery.
- `stage-4-bulk-inputs.md` — bulk fills within caps, delivery scheduling.
- `stage-5-shocks.md` — price shocks, strikes, rationing, inventory bridging.
- `stage-6-cash-interplay.md` — cash draw, payable wall, carrying cost.
- `stage-7-profit.md` — whether timing is rewarded.
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **Critical** — blocks the loop's end-to-end purpose or makes it non-rewarding.
- **High** — central mechanic inert, mispriced, or not grounded in state.
- **Medium** — partially implemented, dead by default, or degraded.
- **Low** — advisory, cosmetic, or minor accounting inconsistency.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix (residual noted); `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.
