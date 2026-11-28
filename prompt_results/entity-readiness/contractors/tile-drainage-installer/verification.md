# Verification — `tiling` custom hire (tile drainage installer)

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

## What was read (direct reads, current tree)

- `lat.md/machinery-labor.md`
- `lat.md/scheduler.md`
- `lat.md/simulation.md`
- `lat.md/crop-operations.md`
- `lat.md/compliance-trade.md`
- `lat.md/community-welfare.md`
- `lat.md/events-markets.md`
- `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-domains.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `README.md`
- `CHANGELOG.md`
- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/engine/commercial-helpers.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/engine/coop-system.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/labour-management.ts`

## What was verified

- `tiling` is in `CONTRACTOR_SERVICE_IDS` and exposed once via `hire_contractor`/`get_contractor_market` with generated closed schema (**source-verified**)
- published constants: base 12000¢/acre (catalog base; dead in handler), peak week 38, 3-week spread, pool 12 crew-days, 25% cancellation, 0.8–1.2 reputation factor (**source-verified**)
- `bookContractor` ignores the offered rate and returns a verified next bookable week at exhaustion (**source-verified**)
- bookings persist on `state.scheduled` and settle at Night with one posting and +2/−3 reputation (**source-verified**)
- compact observation now discloses bookings, crew-days, locked cost and next enabling tool (**source-verified**)
- quote/floor, expiry forfeiture and year-aware capacity are live (**source-verified**)

## What was NOT verified

No public-dispatcher probe, `bun test`, check chain or live model provider was run. Capacity-starvation timing, maturity windows and entity profitability at the chosen seed are not runtime-confirmed. Dated prior artifacts are `committed-artifact` only.

## Resolved findings removed from the current finding set

Compact-observation contractor booking slice and 8-week quotes are now implemented (`observe-views.ts:3180-3408`, `observe.ts:2078-2146`) — the stale 'no compact observation' findings are resolved. Also resolved: Night +2/−3 and expiry forfeiture (`coop-system.ts:501-559,1171-1198`), integer-acre check (`machinery.ts:2165-2178`), adjusted market quotes (`machinery.ts:543-593`), zero owned-machine wear/fuel for hires (`machinery.ts:3000-3002,3086-3088`), due-year-aware capacity (`machinery.ts:495-522`).
