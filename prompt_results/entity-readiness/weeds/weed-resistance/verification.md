# Verification record — Weed-tool ladder and resistance audit (2026-11-28)

## Authorization and boundaries

- Worked only inside `/workspace/farmer-bench`; wrote only to the 8 `prompt_results/entity-readiness/<family>/<entity>/` folders named by the assigned batch.
- No changes to `src/`, `tests/`, catalogs, configuration, `lat.md/`, golden/reference artifacts or sibling audit folders.
- No `bun test`, full check chain, public-dispatcher probe or live model provider (the audit contract forbids them without operator authorization).
- Prior reports and sibling packs were not used to establish current status; they are `historical` only.

## Documents read (intent and implementation map only)

- Focused direct reads of non-test `lat.md/` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`): `crops.md`, `compliance-trade.md`, `precision-agronomy.md`, `enterprise-economics.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `land-water.md`, `plan-prompts.md`, `agent-readiness.md`, `code-quality-improvements.md`, `remediation-state.md`, plus root `README.md` and `CHANGELOG.md` for dated status.
- `plans/` and `deferred/` were not used to establish current status. This is a focused coverage record, not a claim that every `lat.md` file was read end to end.

## Source-first procedure

Findings were derived by direct reads of current source before consulting any prior audit pack. `lat locate` / direct reads were used rather than semantic search. Every cited symbol and tool name was checked with a caller sweep; a gap was kept only if current source still shows it. A previously reported gap whose mechanism is now live is listed under **Now-fixed items**, not counted as an open finding.

Trace chain exercised for every stage:

`TOOL_REGISTRY (`tools/registry.ts`) → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler (`tools/registry/field-work.ts#scout_field`, `crop-animal-expansion.ts`, `field-work-resistance.ts`, `crop-operations.ts`) → engine mutation (`engine/soil.ts`, `agronomy.ts`, `application-constraints.ts`, `pests.ts`, `spatial-nutrients-spray-health.ts`, `crop-completion.ts`, `yield.ts`) → Night (`engine/agronomy.ts#advanceAgronomyNight` call in `tick.ts`) → observation (`engine/observe.ts#buildObservation`, `engine/observe-views.ts`, `tools/registry/observability.ts#weedRiskView`, `engine/observe-alerts.ts`) → settlement (`engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts`) → invariants (`engine/tick.ts#runTick`, `engine/state/invariants.ts:500-502`)`

Caller sweeps performed (definition vs live call site):

`advanceWeedSeedbank, decayHerbicideCarryover, projectWeedSeedbank, projectResistanceTrajectory, resistanceFactorAfterSpray, weedToolDecision, WEED_TOOL_ECONOMICS, weedPassChargeCents, weedStageFromSeedbank, scoutingVisibleResistance, fieldMoaResistance, weedCompletionCharges, buildObservation, weedRiskView, assertStateInvariants`

## Stage gate summary

| # | Stage | Gate bottom line |
|---:|---|---|
| 1 | Identity and state | PASS |
| 2 | Dynamics and live callers | PASS (previous wiring gaps resolved) |
| 3 | Advisory separation | FAIL on stale 'no production caller' premises |
| 4 | Control decision and economics | PASS with provenance caveat |
| 5 | Cross-season persistence | PASS |
| 6 | Observation and alerts | PASS |
| 7 | Failure modes and recovery | PASS |
| 8 | Profit, invariants and repeatability | NOT VERIFIABLE (technical support partly proven) |

## Evidence classes and confidence

- `source-verified`: every file/symbol cited in the stage docs and findings was read directly on 2026-11-28; helper callers were checked by grep. Exact line numbers are given only where re-read this pass.
- `committed-artifact`: the whole-farm scripted reference in root `README.md` and `CHANGELOG.md` is dated evidence only, not a per-entity margin.
- `runtime-probed`: none. No runtime success is claimed anywhere in this pack.
- `historical`: prior-report claims were used only to preserve finding-ID traceability and to locate suggested probes.

## Fixed persona recorded but not executed

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (root `README.md`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no public-dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Post-task checklist status

- Read-only audit: no `lat.md/` file or `@lat:` code comment was added or changed, so the knowledge-graph update step does not apply.
- `lat check`: not run as a documentation gate for this read-only audit; the graph was not modified.

## Items requiring authorization

1. One fixed-seed (seed 3) 365-day public-dispatcher run per entity, before and after the proposed fixes, recording NAV/cash/energy/right/hazard or weed-state deltas.
2. A second-season replay to confirm expiry, drought state, burst/tile history or weed/resistance state persist across the year boundary.
3. Runtime confirmation of the top findings on a cloned run, never against production state.
