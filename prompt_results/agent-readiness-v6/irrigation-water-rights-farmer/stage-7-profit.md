# Stage 7 — Profit

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Terminal water, ledger, NAV and invariants verified structurally; VRI defect distorts realized value and no fixed-seed run executed. | src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — Rights/scheduling/precision/frost/settlement tools resolve once.
- **Registration and availability predicate** — A second irrigation cycle reachable through public tools.
- **Handler** — Night water/energy sweeps run each tick.
- **Engine mutation / Night caller** — Night lifecycle sweeps run.
- **Persisted state and invariants** — Terminal water/NAV/invariants validated at commit.
- **Observation/alert** — Obligations and alerts published.
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/scoring.ts#scoreFarmRun, engine/state/invariants-sensing-marketing-water.ts — source-verified

## Stage verdict

Partially functional: loops wired, but F27-01 remains and economics unverified.

## Findings touching this stage

- **F27-01 (High)** distorts realized irrigation value.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
