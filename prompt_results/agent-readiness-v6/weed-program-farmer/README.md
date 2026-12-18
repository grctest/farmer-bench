# The weed-program farmer — agent-readiness v6 audit

Audit of FarmBench for one narrow strategy: a weed-program manager whose edge is
clean fields without treadmill chemistry — managing the seedbank, herbicide
carryover, same-mode resistance and mechanical control inside label rules. The
question is whether this weed tech tree works end-to-end through the public tool
surface over a full 365-day season, not whether the whole farming life works.

## Verdict

**Overall: Partially functional.**

| Result | Verdict | Basis |
| --- | --- | --- |
| Technical support | **Partially functional** — registration, schema, dispatch, resistance/seedbank/carryover math, label gates, work-order activation, ledger charges, invariants and scoring are all source-verified as live; runtime behaviour was not re-probed and six findings remain (3 Medium, 3 Low). | `source-verified` across `src/farmbench/**`; see the stage documents and [findings-and-fixes.md](findings-and-fixes.md). |
| Economic viability | **Not verifiable** — a fixed-seed 365-day persona run was not executed. Static evidence shows weed costs, yield/quality effects and sale cash are settled, but neither generic reference profitability nor one seed establishes this persona's margin. | Source-derived only; no `runtime-probed` or persona-specific `committed-artifact` claim. |

No stage is called **Fully functional**: the static gates pass, but the
"executed" and "repeatable" gates cannot be closed without a dispatcher probe,
which the operator did not authorize.

## Persona and run record

| Knob | Recorded value | Evidence class |
| --- | --- | --- |
| Seed | `1` (prompt's example only; **not probed**) | planned, not runtime-probed |
| Ruleset / difficulty | `realism_v1` resolved by `resolveRunConfig`; standard difficulty | source-verified (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Canonical `createRun` opening: one 40-acre leased field with two opening zones, 10-machine starting fleet, 1,000-bu hopper bin, $100,000 cash ($10,000,000¢) and a $50,000 operating line; opening inventory has no herbicide and the opening fleet has no weed-capable implement | source-verified (`src/farmbench/engine/scenario.ts#buildStartingState`, `#INVENTORY`; `src/farmbench/catalog/data/equipment.json#starting_fleet`) |
| Horizon | 365 days = 1,460 ticks, 4 phases/day; resistance streaks reset at year boundaries | source-verified (`src/farmbench/engine/agronomy.ts#AGRONOMY_TICKS_PER_DAY`, `#fieldMoaResistance`) |
| Probe authorization | None. A fixed-seed dispatcher probe was skipped as instructed; no runtime claim in this report. | operator constraint |

## Stage verdicts

| # | Stage | Verdict | Document |
| --- | --- | --- | --- |
| 1 | Orientation | **Partially functional** | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Seedbank and carryover | **Partially functional** | [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) |
| 3 | Mode rotation | **Partially functional** | [stage-3-mode-rotation.md](stage-3-mode-rotation.md) |
| 4 | Mechanical control | **Partially functional** | [stage-4-mechanical-control.md](stage-4-mechanical-control.md) |
| 5 | Tillage and rotation | **Partially functional** | [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) |
| 6 | Label gates | **Partially functional** | [stage-6-label-gates.md](stage-6-label-gates.md) |
| 7 | Profit | **Not verifiable economically** (mechanics partially supported) | [stage-7-profit.md](stage-7-profit.md) |

## Findings at a glance

Full detail, exact fixes and regression scenarios:
[findings-and-fixes.md](findings-and-fixes.md).

| Id | Severity | One line |
| --- | --- | --- |
| M-41-2 | Medium | A free `scout_field` walk records the highest-pressure pest guild, so on a multi-pest crop it may leave no weed-focused entry and the herbicide booking is refused `SCOUT_REQUIRED`. |
| M-41-3 | Medium | The advertised weed ladder's herbicide price and labour hours are advisory: `spray_field` is charged by pest profile plus product litres, and `labourHoursPerAcre` has no settlement caller. |
| F41-03 | Medium | The resistance gate runs at spray booking but not at work-order activation, so a queued same-mode pass can activate after resistance crossed the gate. |
| L-41-4 (prior F41-02) | Low | Advisory seedbank projections use fixed escape/control assumptions, disagree with each other and with live completion math. |
| L-41-5 | Low | A weed order with no owned implement is refused with `get_machinery_status` as the enabling tool instead of `buy_machine`/`configure_machine`. |
| F41-04 | Low | `advanceWeedSeedbank` scales growth/cover by `days` but applies control as a flat per-call 0.18, so a batched caller would under-control. |

### Resolved since prior audit

A tracked prior report existed in git HEAD but had been removed from the working
tree before this run; it was consulted only after source-first findings were
formed. Its `F41-02` and `F41-04` are still open (recorded below as `L-41-4` and
`F41-04`), and `F41-03` is confirmed still open. Both leads in the prompt's
"Current implementation notes" were re-derived from current source and are
closed: `L-41-3` (seedbank projection wired to a status read) and `M-41-1`
(weed-pass charge dedupe via structured order tags). See
[findings-and-fixes.md#resolved-since-prior-audit](findings-and-fixes.md#resolved-since-prior-audit)
and [verification.md#historical-lead-mapping](verification.md#historical-lead-mapping).
