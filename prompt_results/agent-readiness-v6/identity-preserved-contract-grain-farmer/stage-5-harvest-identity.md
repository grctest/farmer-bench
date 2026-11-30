# Stage 5 — Harvest and identity

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `specialtyIdentityGates` derive cleanout/off-type/refuge/audit from state; caller pass labels/hours ignored. Specialty delivery deadline is not published (F25-01). | src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates; src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `harvest_field` (*), `record_isolation` (M/A/E), `sample_lot` (M/A/E), `file_specialty_document`.
- **Registration and availability predicate** — Harvest needs mature, trafficable field; identity evidence persisted on lot/field.
- **Handler** — `applyCropWorkOrderCompletion` writes lot with provenance; sampling/isolation persist measured evidence.
- **Engine mutation / Night caller** — Harvest completion via scheduler.
- **Persisted state and invariants** — Lot identity validated at commit.
- **Observation/alert** — `buildObservation` misses specialty delivery deadline (F25-01).
- **Ledger/NAV settlement** — Lot posted once.
- **Exact source symbol / evidence class** — engine/crop-completion.ts#applyCropWorkOrderCompletion, engine/specialty-contracts.ts#specialtyIdentityGates, engine/observe-alerts.ts#namedDeadlines — source-verified

## Stage verdict

Partially functional on observability: identity gates sound, but the delivery deadline never reaches observation.

## Findings touching this stage

- **F25-01 (Medium):** specialty delivery deadlines are exported but have no caller in `namedDeadlines`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
