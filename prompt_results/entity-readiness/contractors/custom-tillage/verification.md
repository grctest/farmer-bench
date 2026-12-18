# Verification and method

## Scope

Audit of the single hireable service `till` ("Custom tillage") in FarmBench: service identity and discovery, the seeded pool and seasonal share, the rate curve and reputation factor, booking/lead time, the real field effect, no-till and trafficability gates, cancellation/penalty, settlement/NAV, standing, observation, and repeatability. Other contractor services, machines, herds and whole-farm strategy are out of scope except where the till hire directly depends on them.

## Fixed evidence context

| Item | Value |
|---|---|
| Seed | `farmbench-audit-till-07` (recorded; no seeded draw evaluated) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts` L233) |
| Opening scenario | `buildStartingState` default: one leased 40-acre field `F-001` (`home_place_40`), $100,000 cash, starting fleet, opening phase `morning` (`initialClock`) |
| Horizon | 365 days / 4 phases (1,460 ticks) |
| Working tree | Dirty at audit time (`git status` shows modified/deleted docs and other files); the audit reads the checked-out source, not `HEAD` |

## Evidence classes

- **source-verified** — read directly from the current working-tree source in this audit.
- **committed-artifact** — committed tests/docs; dated evidence, not runtime proof.
- **runtime-probed** — **none**: no operator authorization, no dispatcher probe, no model provider, no tests or check chain.
- **historical** — prior reports, CHANGELOG entries and the prompt's implementation notes.

## What was read

**In full (source):** `src/farmbench/engine/contractor-capacity.ts`; `src/farmbench/tools/registry/machinery/hire-contractor.ts`; `src/farmbench/engine/commercial-helpers.ts` (rate section); `src/farmbench/engine/tillage-policy.ts`.

**In full or substantial sections (docs):** `lat.md/machinery-labor.md` (Contractor capacity and neighbouring sections); `lat.md/scheduler.md` (Contractor service contracts, capacity); `lat.md/crops.md` (Tillage strategy); `lat.md/weather.md` (work windows and trafficability); `lat.md/finance-night.md` (Night contractor settlement); `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` (machinery/contractor references); `lat.md/enterprise-economics.md` (contractor references); `lat.md/engine-support.md` (rate curve); `lat.md/scoring.md` (buyer standing reference); `README.md`; `CHANGELOG.md` (contractor entries).

**Targeted reads (source):** `src/farmbench/tools/registry/machinery.ts`; `src/farmbench/tools/registry/foundation.ts`; `src/farmbench/tools/registry/advanced-systems.ts`; `src/farmbench/tools/registry/markets.ts`; `src/farmbench/tools/registry/water-operations.ts`; `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/tools/registry.ts`; `src/farmbench/tools/tool-codes.ts`; `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/runner/dispatcher.ts`; `src/farmbench/engine/coop-system.ts`; `src/farmbench/engine/labor-system.ts`; `src/farmbench/engine/crop-operations.ts`; `src/farmbench/engine/crop-interventions.ts`; `src/farmbench/engine/soil.ts`; `src/farmbench/engine/work-windows.ts`; `src/farmbench/engine/reputation.ts`; `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/state/invariants-extra.ts`; `src/farmbench/engine/state/record-state.ts`; `src/farmbench/engine/state/foundation-seams.ts`; `src/farmbench/engine/observe.ts`; `src/farmbench/engine/observe-views.ts`; `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/competitor-arena.ts`; `src/farmbench/engine/scenario.ts`; `src/farmbench/engine/clock.ts`; `src/farmbench/engine/tick.ts`; `src/farmbench/engine/labour-management.ts`; `src/farmbench/engine/finance/obligations-night.ts`; `src/farmbench/engine/custom-job-market.ts` (adjacent shared-helper caller).

**Committed artifacts consulted, not run:** `tests/contractor-quote.test.ts`, `tests/contractor-hire-recorded-only.test.ts`, and the contractor test list (`tests/unit/engine/contractor-forfeiture.test.ts`, `tests/unit/contractfixes-contractors.test.ts`, etc.).

## What was not done

- No `bun test`, no full check chain, no linter, no typecheck command.
- No live model provider.
- No public-dispatcher probe (no operator authorization), so no runtime behaviour was observed.
- No source, tests, catalogs, configuration or `lat.md/` were modified. Only files under `prompt_results/entity-readiness/contractors/custom-tillage/` were written.

## Prompt-versus-source reconciliation

| Prompt phrase | Source reality | Status |
|---|---|---|
| "9-week-ahead booking scan" | 8-week horizon: `weekCount = 8`; `startWeek > currentWeek + 7` refused; `nextWeekWithCapacityFor` scans at most 8 quotes | Discrepancy in the prompt, not the code; documented as an 8-week horizon |
| "quote `ceil(rateCents/10)` per acre" | `contractorRate` returns `Math.ceil(rate / 10) * 10`, i.e. whole-dime rounding, then caps at 2.5× base | Prompt wording is a shorthand; code is dime rounding |
| "peak week 5" | `PEAK_WEEK.till = 5` | Matches source; `lat.md/machinery-labor.md` L85 still says 6 (CT-13) |
| "30 base crew-days × 0.85–1.15" | `BASE_POOL_CREW_DAYS.till = 30`, `0.85 + 0.3 × draw` | Matches |
| "2500¢/acre base × (1 + 1.5 × bookedShare²) capped at 6250" | `contractorRate` + `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` | Matches |
| "reputation factor 0.8 + standing/250" | `contractorAllocationFactor` | Matches, but applied to price too (CT-06) |
| "25% cancellation penalty" | `CONTRACTOR_CANCELLATION_PCT = 0.25` | Matches |

## Limitations

- A source-only audit can prove an impossibility or a missing consumer, but cannot prove a dispatcher path succeeds at runtime.
- The working tree is dirty; findings describe the checked-out files as of 2026-12-18.
- The opening scenario has one field and integer acreage; partial-acre or multi-field behaviour was reasoned from source, not exercised.
- `custom-job-market.ts#customJobFieldEffect` (the reverse direction, the farm doing custom work for neighbours) shares `bookContractor` and `contractorBookingWorkOrder`; it hard-codes `seed: 'farmbench'` and also does not persist a pool drawdown. It is out of this entity's scope but is a regression surface for any CT-01/CT-02 fix.

## Result summary

Overall **Partially functional**; technical support **Partially functional**; economic result **Not verifiable**. Findings: 0 Critical, 2 High, 7 Medium, 12 Low (see [findings-and-fixes.md](findings-and-fixes.md)).
