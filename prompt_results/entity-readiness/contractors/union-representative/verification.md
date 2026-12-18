# Verification method and evidence - union representative (`union_rep`)

## Audit context (recorded for reproducibility)

| Knob | Value |
|---|---|
| Seed | `contractors-union-representative` (the committed union-rep test seed) |
| Ruleset | `realism_v1` (the only ruleset; `run-config.ts#resolveRunConfig`) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` - standard difficulty, full observability, no perturbation, opening cash 10,000,000c, no workers |
| Horizon | 365 days / 4 phases / 1,460 ticks (year 0, day 1 morning to day 365 night) |
| Runtime probe | **Not performed** - no operator authorization; no live model provider; no dispatcher probe |
| Tests / check chain | **Not run** - prohibited by the audit brief |

No draw was evaluated and no season was executed. All numeric conclusions are arithmetic over source constants (for example `P(block) = clamp(3.8 - 4q, 0, 1)`), not observed outcomes.

## Evidence classes used

- **source-verified** - read directly in the current tree (file + symbol + line).
- **committed-artifact** - a committed test/doc/data artifact; dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - none in this audit.
- **historical** - prior audit text, used only to show deltas, never to establish current status.

Every "works" statement in the stage documents is source- or committed-artifact-derived. Runtime success is never claimed.

## What was read

Design docs under `lat.md/` (non-test): `providers.md` (full), `information-programs.md` (relevant sections plus headings), `machinery-labor.md` (Labor, Hiring, Contractor capacity, Worker skill sections), `finance.md` (Ledger, Night settlement, Credit, Obligations), `finance-night.md` (by heading/search), `scheduler.md` (Economy/information and Contractor sections), `scoring.md` (NAV and outcomes, Season orchestration, Rankability), `season-workflows.md` (by heading/search), `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md` (searched), `tools.md` (Tool registry, Dispatcher sessions, Tool contracts), `simulation.md`, `invariants.md`, `error-model.md`, `architecture.md` (rulesets), `public-api.md` (by heading), plus root `README.md` and `CHANGELOG.md` (searched for consultation entries; none).

Source read in full or in relevant part: `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/consultation.ts`, `src/farmbench/engine/info-state.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/clock.ts` (part), `src/farmbench/engine/finance-system.ts` (part), `src/farmbench/engine/finance/payroll-night.ts` (part), `src/farmbench/engine/labour-management.ts` (payroll constants), `src/farmbench/engine/workforce.ts` (spend authority), `src/farmbench/engine/reputation.ts` (part), `src/farmbench/engine/scoring.ts` (scoreFarmRun/NAV), `src/farmbench/engine/observe-views.ts` (consult alert fan-in), `src/farmbench/engine/state/invariants-extra.ts` (consultation + constants), `src/farmbench/engine/state/invariants.ts` (hub), `src/farmbench/tools/registry.ts` (registry/export/availability), `src/farmbench/tools/registry-types.ts` (phases/aliases), `src/farmbench/tools/registry/labor.ts` (hire/pay_bonus/payroll-adjacent), `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/tool-codes.ts` (membership), `src/farmbench/runner/dispatcher.ts` (invoke path), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/providers/prompt.ts` (name priority), `src/farmbench/engine/system-seed.ts`, `src/farmbench/engine/systems.ts` (part).

Committed tests consulted as artifacts (never run): `tests/unit/entity-readiness/contractors-union-representative.test.ts`, `tests/unit/tools/consultation-schema.test.ts`, `tests/unit/engine/consultation-budget-scope.test.ts`, `tests/consultation-conflict.test.ts`, `tests/unit/tools/registry-inventory.test.ts`, `lat.md/tests/unit-entity-readiness.md#contractors-union-representative`.

## What was checked against intent

- Specialist identity, topic, fee, lag, accuracy, bias, conflict; uniqueness and provider visibility of the request.
- Booking, dedupe, caps, integer day arithmetic, ids, cash check, single ledger posting, cancel refund/forfeiture, no mint.
- Night resolution and its sole caller; reply determinism; brief-quality math; the union payroll gate and every consumer.
- Invariant coverage, dispatcher validation order, phase/night locks, error-code registration, observation surfaces, NAV and persistence.
- Cross-cutting wage writers (`pay_bonus`, `hire_worker`) and the second-opinion recovery.

## Delta from the prior report in this folder (historical)

The previous report (dated 2026-12-16) recorded seed `farmbench-audit-union-rep-01`, ruleset `standard` (not a real ruleset id - the sole ruleset is `realism_v1`), and marked Effective as "Pass ... advice is not a mutation by itself" with findings `UNI-A1`/`UNI-A2`. Current source now contains `unionRepLabourBlock` and its `pay_payroll` consumer, so the current finding set supersedes that report: the gate is real, but it is payroll-only, its recovery is dead, and the economics are negative. `UNI-A1`/`UNI-A2` are not carried forward because they described different (pre-remediation) behavior.

## Limitations

- No runtime probe: dispatcher success, the seeded draw for the recorded seed, and a full 365-day season are **not** runtime-verified.
- No tests were run; test files are committed artifacts only.
- Multi-year behavior (retention, id reuse, cross-year bookings) is reasoned from source, not executed.
- The economic result is a structural argument (no benefit path), not a measured per-seed P&L; a single seed could not establish profitability anyway.
