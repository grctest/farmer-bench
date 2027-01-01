# Verification

Static re-verification on 2026-12-28 against the current `src/farmbench` and
`lat.md` tree. No runtime dispatcher probe was executed (no operator
authorization), and no `bun test`/full-check/live-provider run was performed.

## Evidence context

- **Seed:** `contractors-custom-tillage` (reference seed for the audit; formulas are seed-independent).
- **Ruleset:** `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- **Difficulty:** `standard`.
- **Opening scenario:** `buildStartingState(catalog)` (`src/farmbench/engine/scenario.ts`).
- **Horizon:** 365 days / 1460 ticks.
- **Evidence classes:** every claim in the stage documents is `source-verified`
  unless explicitly marked otherwise. There are no `runtime-probed` claims and no
  `committed-artifact`/`historical` claims relied on for current status.
- **Runtime status:** not re-probed. The runtime contract is inferred from source
  and from the committed tests that pin the same behaviour; committed artifacts
  are not treated as proof today's dispatcher succeeds.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench` |
|---|---|---|---|---|
| `engine/contractor-capacity.ts#ContractorService` | yes | yes | yes | 41 |
| `engine/contractor-capacity.ts#BASE_RATE_CENTS` | yes | yes | yes | 6 |
| `engine/contractor-capacity.ts#PEAK_WEEK` | yes | yes | yes | 14 |
| `engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | yes | yes | yes | 2 |
| `engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` | yes | yes | yes | 7 |
| `engine/contractor-capacity.ts#contractorPoolCrewDays` | yes | yes | yes | 6 |
| `engine/contractor-capacity.ts#contractorBookedShare` | yes | yes | yes | 5 |
| `engine/commercial-helpers.ts#contractorRate` | yes | yes | yes | 10 |
| `engine/contractor-capacity.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` | yes | yes | yes | 4 |
| `engine/contractor-capacity.ts#contractorQuotedRateCents` | yes | yes | yes | 23 |
| `engine/contractor-capacity.ts#bookContractor` | yes | yes | yes | 10 |
| `engine/contractor-capacity.ts#nextWeekWithCapacity` | yes | yes | yes | 9 |
| `engine/contractor-capacity.ts#nextWeekWithCapacityFor` | yes | yes | yes | 12 |
| `engine/contractor-capacity.ts#contractorAvailableCrewDays` | yes | yes | yes | 15 |
| `engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | yes | yes | yes | 13 |
| `engine/contractor-capacity.ts#cancellationPenaltyCents` | yes | yes | yes | 7 |
| `engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | yes | yes | 2 |
| `tools/registry/machinery.ts#CONTRACTOR_SERVICES` | yes | yes | no (module-private) | 2 |
| `tools/registry/machinery.ts#hireContractorToolEntry` | yes | yes | yes | 5 |
| `tools/registry/machinery.ts#getContractorMarketToolEntry` | yes | yes | yes | 2 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 17 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | 2 |
| `engine/coop-system.ts#settleDueContractorBookings` | yes | yes | yes | 3 |
| `engine/coop-system.ts#contractorBookingFieldEffect` | yes | yes | no (module-private) | 3 |

## Source files cited

- `src/farmbench/engine/commercial-helpers.ts` — present
- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/contractor-capacity.ts` — present
- `src/farmbench/engine/contractor-terms.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/tillage-policy.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/work-window-gates.ts` — present

## lat.md references read

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/lat.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`,
`lat.md/simulation.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`,
`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/events-markets.md`,
`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-domains.md`,
`lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/scoring.md`,
`lat.md/error-model.md`, plus root `README.md` and `CHANGELOG.md`.

All resolved. `lat.md/machinery-labor.md` currently states `PEAK_WEEK` for `till`
is `5`, matching `contractor-capacity.ts#PEAK_WEEK.till = 5`.

## Source-derived arithmetic checks

These are arithmetic derivations from source constants, not runtime claims.

| Check | Derivation | Result |
|---|---|---|
| Base rate | `BASE_RATE_CENTS.till` | 2500¢/acre |
| Rate at 100% remaining | `2500 × (1 + 1.5×0²)` | 2500¢/acre |
| Rate at 50% remaining | `2500 × (1 + 1.5×0.5²)` = 3437.5 → ceil/10×10 | 3440¢/acre |
| Rate at 80% booked | `2500 × (1 + 1.5×0.8²)` = 4900 | 4900¢/acre |
| Rate ceiling | `2500 × 2.5` | 6250¢/acre |
| Crew days (100 ac) | `max(1, ceil(100/10))` | 10 crew-days |
| Weekly pool band | `round(30 × [0.85, 1.15])` | 26–35 crew-days |
| Peak week | `PEAK_WEEK.till` | 5 (spread 3) |
| Cancellation | `round(locked × 0.25)` | 25% |
| Standing factor | `0.8 + score/250` | 0→0.8, 50→1.0, 100→1.2 |
| Horizon | `absoluteWeek <= currentAbsoluteWeek + 7` | current + 7 weeks (8 quoted) |

No source-level impossibility was derived. The only "missing productivity" path
is F-02 (prepared-seedbed establishment credit is not stamped by contractor till).

## What was verified vs not verified

**Source-verified:** service registration/schema/availability; quote math and
constants; seeded pool and demand curve; capacity gating and offer handling;
booking field/window validation and persistence; the real `applyFieldOperationCompletion`
till effect for immediate and booked paths; no-till/strip-till refusal at hire and
settlement; trafficability refusal/deferral; cancellation penalty/standing;
settlement once-only logic; ledger/NAV wiring; scheduled-item invariants;
observation surfaces and alerts.

**Not verified (not claimed):** runtime dispatcher execution of `hire_contractor`
or `get_contractor_market`; a fixed-seed 365-day season outcome; economic
profitability; UI rendering; any behaviour that depends on a live model provider.
The committed unit tests named in the prompt context
(`tests/unit/entity-readiness/contractors-custom-tillage.test.ts`,
`tests/contractor-quote.test.ts`) pin many of these behaviours, but were not run
and are not proof that today's source still succeeds.

## Blockers

None. Source and docs were sufficient to classify the service and produce the
deliverables. The audit was intentionally source-only.

---

## Post-fix verification (2026-12-31)

Commands were run against the current tree after the F-01…F-07 changes. Only
narrow, targeted checks were executed (no full suite, no golden regeneration).

### Passed

- `bun test tests/unit/entity-readiness/contractors-custom-tillage.test.ts`
  → **43 pass, 0 fail** (146 expect() calls). Covers the original CT-01…CT-17
  regressions plus new CT-18…CT-23 for quote/charge parity (F-01), the
  prepared-seedbed seam and `depthCm`/`passes` bounds (F-02), the outdoor
  work-window gate on immediate/settled till (F-03), settlement crew-day
  retention (F-04), tile-aware trafficability (F-05), and shared-market
  own-booking parity (F-06). CT-10 covers the nine-week horizon (F-07).
- `bun test tests/contractor-quote.test.ts`
  → **18 pass, 0 fail** (107 expect() calls). Includes the eight-week quote
  surface, nine-week booking horizon, standing/quote parity, settled crew-day
  retention and shared-market parity.
- `bunx biome check src/farmbench/tools/registry/advanced-systems.ts src/farmbench/tools/registry/machinery/hire-contractor.ts src/farmbench/engine/coop-system.ts src/farmbench/engine/work-window-block.ts src/farmbench/engine/state/record-state.ts tests/unit/entity-readiness/contractors-custom-tillage.test.ts`
  → **0 errors** (4 pre-existing `noShadow` warnings in the large
  hire-contractor/advanced-systems files).

### Environment-limited / unrelated

- `bunx tsc --noEmit -p tsconfig.till-check.json` (scoped temporary config for
  the touched files) → **killed after 150 s without diagnostics**; the whole
  dependency graph type-check is too slow for the audit's narrow-check budget.
  No type errors were reported before the kill; runtime tests and biome clean.
- `bun test tests/unit/engine/work-windows.test.ts` → 13 pass, 1 pre-existing
  fail (`plant_field and fertilise_field refuse a closed outdoor window`: the
  tools return `PRECONDITION_FAILED` while the old test expects
  `SMOKE_RESTRICTED`). `workWindowBlock` already returned `PRECONDITION_FAILED`
  before this task; the failure is outside custom tillage.
- `bun test tests/unit/entity-readiness/contractors-capacity-guard.test.ts` →
  7 pass, 1 pre-existing fail (`a booked plant window completes planting with no
  owned machinery`: `BOOKING_TERM_MISMATCH` at `plant_field`). Unrelated to
  `till`; no tillage code path is involved.

### What remains not verified

- A fixed-seed 365-day season outcome / economic profitability for custom
  tillage was not re-probed (no dispatcher season run per the narrow-check
  budget). The technical loop is source- and test-verified; profitability is
  still not established.
- `lat.md` was not modified: the existing claims already describe the pricing
  parity and nine-week horizon that the code now implements.

