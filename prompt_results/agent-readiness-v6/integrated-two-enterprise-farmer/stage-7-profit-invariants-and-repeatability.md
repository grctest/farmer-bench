# Stage 7 — Profit, invariants and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F19-02).

## Scope

Keep both domains valid through the year, reconcile combined NAV and shared costs, repeat the seam cycle; a coexistence count is not proof the cross-domain flow changed production or cash.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All two-domain tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Domains coexist and activate from state. | `active-domains.ts#activeDomains`; `state/types.ts#FarmState` | source-verified | Pass |
| Executed | Handler→engine→ledger chains verified per stage. | `tick.ts#runTick`; `systems.ts#createStandardSystems` | source-verified | Pass |
| Effective | Cross-domain flows real (pollination F19-01 fixed); forage budget advisory (F19-02). | `crop-completion-harvest.ts:1004-1047`; `forage.ts#forageAlerts` | source-verified | Partial |
| Observable / recoverable | Observation covers both enterprises. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Mixed-domain invariants asserted; no runtime confirmation. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second seam cycle structurally available; **no fixed-seed 365-day run**, so combined profitability not measured. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** both domains active.
- **Handler:** verified per stage.
- **Engine mutation:** feed/pollination/manure/honey/sales mutations traced.
- **Scheduler / Night caller:** canonical ordered systems with shared capacity.
- **Persisted state / invariants:** mixed-domain invariants after mutation/tick.
- **Observation / alert:** dual-domain observation.
- **Ledger / NAV / settlement:** separate lot cash postings; combined NAV via `scoreFarmRun`.

## Positive path (proposed, not executed)

Fixed-seed run of bees+crop: place hives, harvest crop with pollination factor, harvest/sell honey, assert both domains valid and positive combined NAV.

## Negative / guard path (proposed, not executed)

Feed beyond budget and assert a specific warning (currently fails per F19-02); settle a lot twice and assert no duplicate cash.

## Findings touching this stage

- **F19-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/combined profitability **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
