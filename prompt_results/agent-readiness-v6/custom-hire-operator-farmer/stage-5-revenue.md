# Stage 5 — Revenue

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Published rate × units, owner-hour conflicts, caps, direct costs and late liability post once; caller rate/unit/client marks cannot create revenue. | src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents / #customWorkMarginCents; src/farmbench/engine/finance.ts#recordCustomWorkSale | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `accept_custom_job`, `record_ancillary_income` (M/A/E).
- **Registration and availability predicate** — Ancillary caps, owner-hour conflicts and season gates apply.
- **Handler** — `customWorkMarginCents`/`cappedAncillaryIncomeCents` compute net; `recordCustomWorkSale` posts.
- **Engine mutation / Night caller** — Revenue posts synchronously; bookings settle Night.
- **Persisted state and invariants** — Ledger balanced; duplicate acceptance idempotent at commit.
- **Observation/alert** — Capped/loss-making jobs still reconcile with specific notices.
- **Ledger/NAV settlement** — One balanced ledger/NAV posting.
- **Exact source symbol / evidence class** — engine/ancillary-income.ts, engine/finance.ts#recordCustomWorkSale, engine/scoring.ts#scoreFarmRun — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
