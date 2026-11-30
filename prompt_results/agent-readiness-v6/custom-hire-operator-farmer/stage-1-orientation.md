# Stage 1 — Orientation

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Published neighbour offers, owner-hour requirements, deadlines, capacity, fleet and standing are visible; dedicated fallback keys absent (F26-02). | src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries; src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `get_contractor_market` (*), `quote_custom_job` (M/A/E), `get_reputation` (*), `get_community` (*), `get_machinery_status` (*), `get_profit_levers` (*).
- **Registration and availability predicate** — Market/finance/community registry entries; reads phase `*`.
- **Handler** — Handlers derive offers/deadlines from published state.
- **Engine mutation** — No mutation (orientation).
- **Scheduler/Night caller** — Not applicable to reads.
- **Persisted state and invariants** — State validated at commit.
- **Observation/alert** — `buildObservation` exposes offers and deadlines.
- **Ledger/NAV settlement** — No posting.
- **Exact source symbol / evidence class** — registry/market-channels.ts, registry/finance.ts, registry/community.ts, engine/custom-job-market.ts#publishedCustomJobOffers — source-verified

## Stage verdict

Partially functional only on schema drift (F26-02, Low); reads themselves are sound.

## Findings touching this stage

- **F26-02 (Low):** no dedicated fallback key entries for quote/accept tools.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
