# Adaptive strategy-switching farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Pivot wiring, carry-over and event alerts are live; livestock retirement leaves linked seams unsettled. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Pivots that add capacity (bees/livestock, land, crew, machines) and carry-over pause/resume reach real handlers; exit paths are reachable but one verified defect remains: **F15-02 (Medium)** `retire_enterprise` clears livestock/apiary records without settling linked inventory, work orders, contracts or cash.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day pivot sequence with switch costs was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Mid-season strategy pivots through the public tool surface — add enterprise, acquire capacity, exit/re-scope, carry-over — not deep physics of any one enterprise. Household/succession tools out of scope.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Plan and monitor | Fully functional by source | [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) |
| 2 | Trigger detection | Fully functional by source | [stage-2-trigger-detection.md](stage-2-trigger-detection.md) |
| 3 | Pivot A: add an enterprise | Fully functional by source | [stage-3-pivot-a-add-an-enterprise.md](stage-3-pivot-a-add-an-enterprise.md) |
| 4 | Pivot B: acquire capacity | Fully functional by source | [stage-4-pivot-b-acquire-capacity.md](stage-4-pivot-b-acquire-capacity.md) |
| 5 | Pivot C: exit or re-scope | Partially functional | [stage-5-pivot-c-exit-or-re-scope.md](stage-5-pivot-c-exit-or-re-scope.md) |
| 6 | Carry-over | Fully functional by source | [stage-6-carry-over.md](stage-6-carry-over.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issue

1. **F15-02 (Medium)** — `retire_enterprise target=livestock` returns OK after `state.livestock = []` (`diversification.ts:641-653`) without settling herd-linked inventory, work orders, contracts or cash; the apiary branch marks contracts `settled` with `fulfilledColonies: 0` and no booking-fee settlement (654-674). **source-verified.**

## Now-fixed / re-verified items

- F15-01 (`advanceSpeciesChoresNight` live Night caller in `labor-system.ts:701`) — **re-verified fixed**. **source-verified.**
- F15-03 (active-event alerts with `expiresAtTick` in observations) — **re-verified fixed**. **source-verified.**
- Opportunity-slice rotation via `selectObservedOpportunities` — re-verified present. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F15-02 Medium. F15-01/03 resolved; no other integrated finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
