# Stage 5 — Frost and winter

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Same-day frost-arm resolution at Night, actual-temperature outcomes, pivot service, drainage outlets, day-280 winterisation and burst-pipe refusal/repair are wired. | src/farmbench/engine/water-operations.ts#armFrostProtection / #advanceWaterOpsNight; src/farmbench/engine/water-rights.ts#frostProtectionOutcome / #winterisationStatus / #burstPipeOutcome | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `manage_water_ops frost|pivot|outlet|status` (M/A/E), `winterise_irrigation` (M/A/E), `plant_field` frost gates/overrides.
- **Registration and availability predicate** — Water-ops registry; frost/winter prerequisites and deadlines.
- **Handler** — Handlers arm frost protection, service pivot, set drainage and winterise.
- **Engine mutation / Night caller** — `advanceWaterOpsNight` has live Night caller in `labor-system.ts`.
- **Persisted state and invariants** — Water-ops state validated at commit.
- **Observation/alert** — Alerts arrive before freeze; enabling tools published.
- **Ledger/NAV settlement** — Service/winterisation costs posted once.
- **Exact source symbol / evidence class** — registry/water-operations.ts#waterOpsToolEntries, engine/water-operations.ts#advanceWaterOpsNight, engine/labor-system.ts — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
