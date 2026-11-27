# Stage 5 — Task assignment, review and delegation

`donate` and `trade_with_neighbour` validate neighbour, product and quantity, but neither validates the lot by id nor checks `ORG_OWNER_ID`/delegation authority. Rejections are non-destructive; alias normalization is partial.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Neighbour id validated before mutation | source-verified | `tools/registry/community.ts:335-339` (trade), `:555-564` (donate) — `findNeighbour`, `UNKNOWN_NEIGHBOUR` | Pass |
| Lot and quantity validated before mutating inventory | source-verified | `tools/registry/community.ts:348-355` (trade quantity), `:572-586` (donate product/quantity) — product + quantity only, **no lot id accepted** | Partial |
| `ORG_OWNER_ID` governs who may commit produce | source-verified | `ORG_OWNER_ID` defined at `engine/delegation.ts:29` and used in org-chart/task review (`delegation.ts:52-99`, `:217`, `:475`) and `registry/delegation.ts`, `registry/labor.ts`; not referenced by community tools | **Fail** |
| Rejected donation rolls back without removing lot or granting standing | source-verified | All early returns in `tools/registry/community.ts:561-586`, `:626-639` return the original `state`; standing/reputation applied only on the success path (`:603-616`, `:648-661`); batch rollback `runner/session-snapshot.ts` | Pass |
| Alias keys normalize | source-verified | `TOOL_ARG_ALIASES` (`tools/registry-types.ts:206-269`) has `lot_id→lotId`, `product_id→productId`, `counterparty_id→counterpartyId`, but **no `neighbour_id→neighbourId`**; handlers use `stringArgAny` (`:107-112`, `:335`, `:555-560`, `:679-682`) so snake_case still reaches them at dispatch | Partial (FB-02) |
| Donation cannot be routed through sale handler by relabelling | source-verified | `trade_with_neighbour` rejects `action` outside buy/sell (`community.ts:412-418`); `donate` ignores `action`; `buildSettlementTicket` callers limited to `engine/elevator.ts:271`, `:1036`, `tools/registry/logistics.ts:561` | Pass |

## Full operational trace

- **Public tool / action + exact schema.** `trade_with_neighbour` action `buy|sell` with `neighbourId|neighbour_id`, `product|productId`, `quantity|qty` (`tools/registry/community.ts:326-331`, `:334-352`); `donate` action `donate` with `neighbourId|neighbour_id|recipient`, `product`, `quantity|qty` or `amountCents|amount_cents|amount` (`:547-552`, `:565-571`, `:621-625`). Exported schema omits `neighbourId` (FB-02).
- **Registration / availability predicate.** One entry each in `communityToolEntries` (`:95`), assembled at `tools/registry.ts:182`, uniqueness asserted at `:432-441`; phase `M/A/E`; no authority predicate.
- **Handler.** `invokeToolCore` → `validateToolArgs` (`runner/tool-validation.ts:39-71`) → `normalizeToolArgKeys` (`registry-types.ts:276-309`) → `tool.invoke` (`dispatcher.ts:1385-1389`). `donate` handler `community.ts:553-665`; trade handler `:332-477`.
- **Engine mutation.** Inventory reduction (`:587-602`, `:449-457`); cash via `applyCashLedger` (`community.ts:67-91`) on sales/buys/cash donations; standing/reputation deltas. No delegation record is written or read.
- **Scheduler / Night caller.** No work order is created for a donation; `runScheduler` (`engine/scheduler/index.ts`) is not involved.
- **Persisted state + invariants.** Inventory lots and neighbour/reputation records are persisted; `assertCommunity`/`assertReputation` (`invariants-community.ts:8-92`) and invariant hub (`invariants.ts:89`, `:130-131`) validate them. No authority record for donations.
- **Observation / alert.** `get_community`, `get_reputation`, `get_task_queue`/`get_org_chart` for delegation; no donation task appears in the queue.
- **Ledger / NAV settlement.** Trade sell posts `other_income` cash (`community.ts:458-464`); product donation posts no ledger entry; cash donation posts `professional_fees` debit. `postLedgerEntry` balance check at `engine/ledger.ts:132-159`.
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Schemas omit neighbour id and lot id (FB-02) |
| Reachable | Pass | No state gating beyond inventory/cash |
| Executed | Pass | Real handler reached through dispatcher |
| Effective | Partial | Mutation real; no lot-id binding or authority check (FB-06) |
| Observable + recoverable | Partial | Non-destructive rejections; no task/review surface |
| Settled + durable | Pass | Persisted state validated |
| Repeatable + economical | Partial | Replay by arg variation (FB-04) |

Findings: **FB-02 (High)**, **FB-04 (Medium)**, **FB-06 (Medium)**.
