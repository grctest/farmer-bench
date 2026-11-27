# Stage 5 — Margin call

The short-option margin call is now wired and economically reachable. v1 found a 4% futures maintenance rate against 15–18% posted margin (a >3.75× strike move needed); the current engine uses a dedicated 20% option rate and nets already-posted margin, so an ordinary adverse close can trigger a real cash debit.

## What works

- `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` and `optionMaintenanceMarginPct()` (`src/farmbench/engine/options.ts:303-308`); `OPTION_MAINTENANCE_MARGIN_RATE` is documented at `:298-302`.
- `optionMarginCallCents` (`:458-477`) computes `required = underlying × qty × maintenancePct` and returns `max(0, required − posted margin)`, ignoring long/closed positions (`:464`). [[lat.md/enterprise-economics#Options and negotiation]]
- Night caller 1: `postOptionMarginCalls` (`src/farmbench/engine/market-system.ts:1167-1214`) debits `margin`, credits `cash`, increments `position.marginCents`, emits a deduplicated `OPTION_MARGIN_CALL` notice, and recomputes `finance.cashCents`; it is invoked at `:256`.
- Night caller 2: `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:153-203`) uses `max(optionMaintenanceMarginPct(), futures rate)` so the two nightly paths agree (`:150-156`) and cannot double-charge; it is wired through `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts:25-29`) into `finance-system.ts:113`.
- `margin` is a NAV asset at par (`src/farmbench/engine/scoring.ts:408,436,473,494,515`), so F-06 from v1 is closed.

## What is broken or missing for an AI agent

- There is no dedicated "respond to margin call" action: the agent can only add cash by trading or wait for auto-settle. A margin notice has no enabling tool (F-05), so the defining persona response is not tool-addressable even though the cash event is real.
- The two nightly margin paths run in different systems (`market-system` and `finance-system`) and rely on a comment-level rate alignment (`financial-lifecycle.ts:150-152`) rather than a shared constant at the call site; a future rate change could reintroduce double charging.

## How to fix

- Add `OPTION_MARGIN_CALL` → `settle_option` (or a `fund_margin` action) to `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1435`) and expose `marginCallCents` on the `SalesMarketPositions.options` row.
- Factor the maintenance rate into a single exported constant used by both night paths and add a seeded test asserting one debit for one shortfall.

## Evidence

Source-verified: `options.ts:298-308,458-477`; `market-system.ts:256,1167-1214`; `financial-lifecycle.ts:150-203`; `lifecycle-night.ts:25-29`; `finance-system.ts:113`; `scoring.ts:408-515`. Runtime probe unavailable (EIO), see folder README.
