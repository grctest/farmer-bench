# Stage 2 — Contracting

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `sign_specialty_contract` creates programme contract and delivery schedule with duplicate-idempotency; only published document ids file. | src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries; src/farmbench/engine/specialty-contracts.ts#programmeIdForContract | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `sign_specialty_contract` (M/A/E), `file_specialty_document` (M/A/E); `sign_marketing_contract` is the separate forward family.
- **Registration and availability predicate** — Contract tools gated by market domain and phase.
- **Handler** — Handlers create contract, validate delivery slot/day and file published docs.
- **Engine mutation / Night caller** — Contract state mutated synchronously.
- **Persisted state and invariants** — Contract state validated at commit.
- **Observation/alert** — `namedDeadlines` covers forward contracts only (see F25-01 for specialty gap).
- **Ledger/NAV settlement** — No immediate cash posting.
- **Exact source symbol / evidence class** — registry/markets-specialty.ts#specialtyMarketToolEntries, engine/specialty-contracts.ts — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
