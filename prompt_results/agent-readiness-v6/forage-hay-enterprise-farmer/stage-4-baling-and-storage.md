# Stage 4 — Baling and storage

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Baling creates a provenance `ForageLotRecord` plus an ordinary `hay` inventory lot; storage cost/quantity/value and Night spoilage persist with unique ids. | src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion / #advanceForageNight; src/farmbench/engine/state/invariants-extra.ts#assertForageState | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `manage_forage action=schedule operation=bale_forage`.
- **Registration and availability predicate** — Baling requires field plan, mature windrow and storage band capacity.
- **Handler** — Completion creates provenance lot plus `hay` inventory lot.
- **Engine mutation / Night caller** — `advanceForageNight` synchronizes spoilage once per Night.
- **Persisted state and invariants** — `assertForageState` bounds lots/windrows/tests; unique ids at commit.
- **Observation/alert** — Failed bale gives actionable recovery; storage status published.
- **Ledger/NAV settlement** — Storage cost posted once.
- **Exact source symbol / evidence class** — engine/forage.ts#applyForageWorkOrderCompletion, engine/state/invariants-extra.ts#assertForageState — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
