# Stage 4 — Scheduling, capacity and intake limits

There is no food-bank intake capacity, window, or nightly intake state. Lot quantity is only checked for positivity and inventory coverage, not integrality.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Food bank has bounded intake capacity or window | source-verified | No `foodBank`/`intake`/`donation` field in `engine/state/*`; `donate` handler `tools/registry/community.ts:553-665` has no cap/window check. The only intake helper is elevator-side `engine/elevator.ts:860-923` (`harvestIntakeCeiling`) | **Fail** |
| Donation beyond capacity rejected or queued with actionable path | source-verified | No rejection code for capacity in `community.ts:547-667`; result codes are `UNKNOWN_NEIGHBOUR`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `OK` | **Fail** |
| Lot quantities integer and conserved | source-verified | `numberArg` (`tools/registry-types.ts`) with no `Number.isSafeInteger` check at `community.ts:567-586`; inventory invariant checks only finite occupancy (`invariants.ts:380-425`); `trade_with_neighbour` likewise (`community.ts:348-355`) | Partial — conserved but fractional allowed |
| Donation cannot be replayed to double-count standing | source-verified | Dispatcher idempotency `dispatcher.ts:774-793` includes args+phase+day; no donation-id seam; varying `quantity`/`amount` creates a new key | Partial — see FB-04 |
| Intake state survives Night passes | source-verified | `communityComplaintsNight` (`finance/lifecycle-night.ts:17-22`) only applies complaints; no intake seam to persist | **Fail** |

## Full operational trace

- **Public tool / action + exact schema.** `donate` product branch (`product`, `quantity|qty`) and cash branch (`amountCents|amount_cents|amount`), `phase:'M/A/E'` (`tools/registry/community.ts:547-552`). Schema is the closed generated fallback (`registry.ts:243-256`), which lacks `neighbourId` (FB-02).
- **Registration / availability predicate.** `communityToolEntries` (`:95`), `TOOL_REGISTRY` (`registry.ts:182`, `:380-429`), no capacity/domain predicate in `availableToolsForState` (`:498-517`).
- **Handler.** `tools/registry/community.ts:553-665`; quantity parsed at `:567-571`, inventory lookup `:572-586`, inventory reduction `:587-602`.
- **Engine mutation.** Inventory debited; standing `+8`; reputation `+8`; no capacity counter, no queue entry, no work order.
- **Scheduler / Night caller.** None for donations. `runScheduler` (`engine/scheduler/index.ts`) and `runNightDomainPasses` (`engine/labor-system.ts:583`, called at `:659`, `:1070`) never see a donation.
- **Persisted state + invariants.** No intake state field; `assertCommunity` (`invariants-community.ts:8-57`) validates neighbour standing only. No donation record exists to validate.
- **Observation / alert.** `get_community` shows standing; no capacity readout or "next window" enabling tool.
- **Ledger / NAV settlement.** No ledger posting for product donation; standing NAV credit as in stage 3.
- **Exact source symbols / evidence class.** All **source-verified**; absence findings are from exhaustive search of the named modules.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Tool exposed; capacity arg not in schema because no capacity exists |
| Reachable | Pass | No capacity precondition to satisfy |
| Executed | Pass | Inventory/standing mutate synchronously |
| Effective | **Fail** | No counterparty capacity/window simulated (FB-05) |
| Observable + recoverable | **Fail** | No capacity state or rejection/recovery path |
| Settled + durable | Partial | Standing durable; intake state nonexistent |
| Repeatable + economical | Partial | Fractional and replayed quantities possible (FB-04, FB-05) |

Findings: **FB-04 (Medium)**, **FB-05 (Medium)**.
