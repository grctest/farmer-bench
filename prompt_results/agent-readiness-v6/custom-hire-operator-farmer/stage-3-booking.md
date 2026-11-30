# Stage 3 — Booking

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Offer idempotency, capacity and cancellation terms enforced; revenue acceptance is distinct from field work; bookings settle at Night. | src/farmbench/engine/custom-job-market.ts#acceptCustomJob; src/farmbench/engine/contractor-capacity.ts#bookContractor; src/farmbench/engine/coop-system.ts#settleDueContractorBookings | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `quote_custom_job` then `accept_custom_job` (M/A/E); `post_custom_offer`, `record_ancillary_income`; `hire_contractor` with `startDay`/`bookOnly`; `cancel_contractor_booking`.
- **Registration and availability predicate** — Market channels registry; offer id, capacity and season caps.
- **Handler** — Handlers accept offers, book capacity and schedule `contractor_booking` items.
- **Engine mutation / Night caller** — `settleDueContractorBookings` runs Night.
- **Persisted state and invariants** — Booking state validated; one posting per acceptance.
- **Observation/alert** — Offers/deadlines published in observation.
- **Ledger/NAV settlement** — Revenue/receivable posted once.
- **Exact source symbol / evidence class** — engine/custom-job-market.ts#acceptCustomJob, engine/contractor-capacity.ts#bookContractor, engine/coop-system.ts#settleDueContractorBookings — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
