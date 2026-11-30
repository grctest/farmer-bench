# Stage 6 — Heat at flowering

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Predicted/actual flowering via GDD/vernalization/photoperiod feeds `floweringHeatYieldFactor` and the same persisted grade reaching every sale outlet. | src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor; src/farmbench/engine/phenology.ts#dailyQualityProduct | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — No dedicated tool; flowering effects flow through planting/development reads and harvest.
- **Registration and availability predicate** — Dev effects require a live planted stand.
- **Handler** — `gddForDay`, `stageForGdd`, `vernalizationProgress`, `photoperiodFactor`, `dailyQualityProduct` compute persisted quality.
- **Engine mutation / Night caller** — Night development advances stand and quality.
- **Persisted state and invariants** — Quality persisted on stand/lot at commit.
- **Observation/alert** — `buildObservation` exposes predicted flowering.
- **Ledger/NAV settlement** — Grade reaches sale via lot.
- **Exact source symbol / evidence class** — engine/phenology.ts#dailyQualityProduct, engine/timing-curves.ts#floweringHeatYieldFactor — source-verified

## Stage verdict

Fully functional: heat loss is persisted quality, not a cosmetic advisory.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
