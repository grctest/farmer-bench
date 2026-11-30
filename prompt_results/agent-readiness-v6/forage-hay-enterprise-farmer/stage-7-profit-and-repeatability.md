# Stage 7 — Profit and repeatability

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Stored hay value enters NAV once; F23-01 can inflate sale premium via caller-declared crop identity. | src/farmbench/engine/state/nav.ts#detailedNavSync; src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — All forage, feed and sale tools resolve once.
- **Registration and availability predicate** — A second cutting/baling/sale cycle reachable through public tools.
- **Handler** — Night cure/spoilage and sale settlement run from live callers.
- **Engine mutation / Night caller** — `advanceForageNight` runs each Night; sale synchronous.
- **Persisted state and invariants** — Invariants validated at commit; year-boundary storage not runtime-probed.
- **Observation/alert** — Forage status/alerts published in observation.
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/labor-system.ts, engine/state/nav.ts#detailedNavSync, engine/scoring.ts#scoreFarmRun — source-verified

## Stage verdict

Partially functional: loop wired, but the high-severity premium-identity defect remains and economics unverified.

## Findings touching this stage

- **F23-01 (High)** distorts realized sale value.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
