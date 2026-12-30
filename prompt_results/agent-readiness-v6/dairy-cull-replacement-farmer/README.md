# The dairy-cull and replacement farmer — agentic readiness audit

Audit of FarmBench under the narrow **herd-turnover manager** persona for
`prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`.
Re-derived from current source on 2026-12-29. No live model provider, no test
suite, and no fixed-seed dispatcher probe were run (no operator authorization).

## Overall verdict

**Partially functional.**

- **Technical support:** the public buy → milk → cull → settle → replace rails
  exist, share one sale gate, and post cash/ledger/NAV through the engine
  helpers (`source-verified`). However the outlets disagree on the price of the
  same state-derived cull (High), the auction/processor-delivery actions are
  not in the provider-visible `manage_livestock` action list (Medium), and a
  top-up purchase locks the whole herd out of every sale outlet for six days
  (Medium).
- **Economic result:** source-derived arithmetic at calibrated milk price and
  nominal feed value shows a positive per-cow 305-day turnover margin, but it
  was **not** runtime-probed and does not prove persona profitability. The
  `cull_livestock` outlet ignores the state-derived cull class, so outlet
  selection is not economically coherent.

## Run metadata

No runtime probe was executed in this pass. Everything below is
`source-verified` unless explicitly labelled `historical` (prior-report leads)
or `committed-artifact` (none used).

- Seed: n/a (no run)
- Ruleset: n/a (docs describe the canonical `standard` ruleset)
- Opening scenario: n/a (the canonical `standard` opening carries one 60-head
  `layer` flock `H-001` and no dairy herd — `src/farmbench/engine/scenario.ts#LIVESTOCK`)
- Livestock detail level: n/a (`herd` is the default; `cohort`/`individual`
  detail changes SCC authority and per-animal selection)
- Horizon: n/a (the design horizon is one 365-day, 4-phase/day season)

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Current-tree code paths, symbols, schemas, arithmetic |
| `committed-artifact` | None available for this scenario in this pass |
| `runtime-probed` | None — no dispatcher probe was executed |
| `historical` | Prior-report finding IDs and prior-run leads only |

## Finding summary

| ID | Severity | Status | Summary |
|---|---|---|---|
| DC-01 | — | resolved (verified) | First-dairy-herd lactation claim is stripped at the `buy_livestock` facade |
| DC-02 | Low | resolved (verified) / advisory residual | `replacementTargetForHerd` has live read callers, but drives no production decision |
| DC-03 | High | open | `cull_livestock` ignores the state-derived cull class and out-pays `manage_livestock action=sell` |
| DC-04 | Medium | open | `auction` and `processor_delivery` actions are missing from the provider-visible action list/description |
| DC-05 | Medium | open | Arrival standstill is herd-wide: one top-up purchase blocks every sale outlet for six days |
| DC-06 | Low | open | `cull_livestock` has no pre-trade quote, and the `sales.culls` quote is for a different outlet |
| DC-07 | Low | open | `cull_livestock` provider schema omits the `animalIds`/cohort scope its handler supports |
| DC-08 | Low | open | Per-animal `DEADSTOCK_NOT_SALEABLE` scoped rejections carry no `enablingTool` |
| DC-09 | Low | open | `dairyReplacementValuation` prices the first `dairy_cow` herd, not the receiving herd |
| DC-10 | Low | open | Daily milk yield is not published in the status/observation read path |

Prior IDs the prompt says must not be re-reported as open: `DC-01` (first-herd
lactation claim) and `DC-02` "no live caller" are resolved and only named in the
matrix above. The prior "Medium F2" deadstock rejection naming
`manage_livestock action:depopulate` is no longer present in the current gate
(`livestock-sale-gate.ts#livestockSaleEnablingTool` now maps
`DEADSTOCK_NOT_SALEABLE` → `husbandry_task action:dispose`); a narrower
individual-scope dead-end remains as DC-08.

## Report contents

- [verification.md](verification.md) — evidence matrix, anchors, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-cull-signals.md](stage-2-cull-signals.md)
- [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md)
- [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md)
- [stage-5-cull-outlets.md](stage-5-cull-outlets.md)
- [stage-6-rate-pressure.md](stage-6-rate-pressure.md)
- [stage-7-profit.md](stage-7-profit.md)

## Method

- Read the design docs the prompt names (`lat.md/livestock-systems.md`,
  `livestock.md`, `enterprise-economics.md`, `events-markets.md`, `finance.md`,
  `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`,
  `invariants.md`, `simulation.md`, `scoring.md`) plus root `README.md` and
  `CHANGELOG.md` before consulting source.
- Traced every stage from `TOOL_REGISTRY` through
  `availableToolsForState`, `validateToolArgs` / `normalizeToolArgKeys`,
  `invokeTool` / `invokeToolCore`, the handler, the engine mutation, the
  Night/tick caller, the observation builder, ledger/NAV settlement and the
  invariant checks.
- Grepped every named helper for callers so "implemented helper" is not
  mistaken for "live loop".
- Source-derived arithmetic only; no runtime claims.

