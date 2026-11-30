# Stage 7 — Outcome and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F15-02).

## Scope

Plan variance, mixed-domain invariants, cash/NAV, a second pivot or equivalent season path through day 365; a changed plan record is not proof the new enterprise ran or that the year was profitable.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Outcome reads (variance, NAV, observation) registered. | `src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries`; `registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Domain activation/deactivation paths reachable via pivots. | `active-domains.ts#activeDomains` / `#assertDomainCapabilities` | source-verified | Pass |
| Executed | Mixed-domain mutation→invariant chain verified by source. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertFarmPlanState` / `#assertLandEnterpriseState` | source-verified | Partial |
| Effective | Exit leaves orphaned balances (F15-02); new domain simulation verified for add pivots. | `diversification.ts:641-674`; `tick.ts#runTick` | source-verified | Partial |
| Observable / recoverable | Observation bounded; enabling tools named. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Ruleset/opening explicit in source; mixed-domain NAV computed on same basis. | `engine/run-config.ts#resolveRunConfig`; `state/opening-scenarios.ts#buildOpeningState`; `state/nav.ts#assessNavAcrossStates` | source-verified | Pass |
| Repeatable / economical | **No fixed-seed 365-day pivot run**; switch-cost profitability not measured. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** active domains from state.
- **Handler:** verified per stage.
- **Engine mutation:** add pivots mutate; exit pivot defect F15-02.
- **Scheduler / Night caller:** canonical fixed system set; domains advance in canonical slots.
- **Persisted state / invariants:** mixed-domain invariants asserted; no runtime confirmation.
- **Observation / alert:** terminal observation and variance reads.
- **Ledger / NAV / settlement:** `scoreFarmRun` and `assessNavAcrossStates`.

## Positive path (proposed, not executed)

Fixed-seed run: crop base → bees pivot → lease → hire → small herd, then exit, and assert positive year after switch costs with mixed-domain invariants.

## Negative / guard path (proposed, not executed)

Exit an enterprise holding a lot twice; assert no orphaned balance or duplicate NAV (currently fails per F15-02).

## Findings touching this stage

- **F15-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/profitability **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
