# Sale block

**Scope:** `neighbourSaleBlock` gates the relevant outlets and returns the specific enabling tool.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Functional — every neighbour-facing sale/donation outlet passes the persisted lot through the shared outlet gate, and the refusal carries a specific code. One remediation string is prose rather than a callable tool.**

`neighbourSaleBlock` is the authoritative food-safety gate for neighbour trades (`trade_with_neighbour` sell), co-op delivery (`deliver_to_coop`) and donations (`donate`). All three callers pass the resolved inventory lot, so the committed-lot fix is live and a caller cannot substitute a sound label for a held or condemned lot. It returns a structured `{ code, enablingTool, disposal? }` that the tool surface returns unchanged. The one gap is `WITHDRAWAL_ACTIVE`, whose `enablingTool` is the sentence `wait for source herd withdrawal to end`, not a registered tool.

## Gate evidence matrix

| Gate | Result | Evidence | Source | Class |
|---|---|---|---|---|
| Exposed | pass | `trade_with_neighbour` (community order 85), `deliver_to_coop` (84.5) and `donate` (87) are in `communityToolEntries`, admitted through `providerVisibleTools`, phase `M/A/E`, and all call `neighbourSaleBlock` | `src/farmbench/tools/registry/community.ts:516-620`, `:910-1030`, `:1415-1510`; `src/farmbench/engine/community.ts:375-441` | source-verified |
| Reachable | pass | Two tradeable neighbours (`farm`, `beekeeper` via `TRADE_COUNTERPARTY_KINDS`), two donation recipients (`food_bank`, `town` via `DONATION_COUNTERPARTY_KINDS`) and a co-op neighbour exist; a harvested grain lot is `bu` and traceable through `harvestReport` | `src/farmbench/engine/community.ts:96-104`; `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/engine/food-safety.ts:463-486` | source-verified |
| Executed | pass | `neighbourSaleBlock` checks honey withdrawal/apiary, the shared `sharedOutletLotBlock` (hold/residue/traceability/quarantine/unsound), `gradedLotSaleGate` for graded lots, and `finishedGoodSaleGate` for processed goods | `src/farmbench/engine/community.ts:375-441`; `src/farmbench/engine/food-safety.ts:928-1045` | source-verified |
| Effective | pass | A refusal returns before any inventory, ledger or standing mutation in all three handlers; the code is propagated in `data` (`...saleBlock` / `code` + `enablingTool`) | `src/farmbench/tools/registry/community.ts:597-612`, `:1027-1038`, `:1499-1512`; `src/farmbench/engine/community.ts:395-441` | source-verified |
| Observable | pass | Response data discloses the refusal code and enabling tool; the food-safety/chain-audit reads expose the underlying lot truth; held/condemned lots can be inspected via `get_food_safety_status` | `src/farmbench/engine/community.ts:375-441`; `src/farmbench/engine/food-safety.ts:613-661` | source-verified |
| Recoverable | **partial** | Most codes name a real tool (`record_chain_audit`, `get_food_safety_status`, `sample_lot`, `dispose_expired_finished_good`, `manage_bees action:harvest honey after withdrawal`). `WITHDRAWAL_ACTIVE` returns prose, not a tool name | `src/farmbench/engine/community.ts:425-441` | source-verified |
| Settled & durable | pass (read-only gate) | `neighbourSaleBlock` is a pure check over persisted state; a refusal does not mutate state. Per-outlet call sites re-check the same state on the next call | `src/farmbench/engine/community.ts:375-441` | source-verified |
| Repeatable & economical | pass | Gate is deterministic per lot/state; no caller flag can clear it | `src/farmbench/engine/community.ts:375-441` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `trade_with_neighbour` (`neighbourId`, `action`, `product`, `quantity`), `deliver_to_coop` (`lotId`, `bushels`/`quantity`), `donate` (`neighbourId`, `product`, `quantity`, `actingAs`) |
| Registration & availability | all three in `communityToolEntries`, admitted (`providerVisibleTools`), phase `M/A/E`, no state `available` predicate; `deliver_to_coop` requires `extendedSystems.coop` (returns `PRECONDITION_FAILED` + `enablingTool: join_coop`) |
| Dispatcher path | `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` → `invokeTool` |
| Handler | `deliver_to_coop` (`tools/registry/community.ts:516`), `trade_with_neighbour` (`:910`), `donate` (`:1415`) |
| Engine mutation | none on refusal; on success the handlers retire inventory and post the sale/donation ledger in the same state transition |
| Scheduler / Night caller | N/A (synchronous tool gate); the food-safety state it reads is produced by earlier tool calls and Night ticks |
| Persisted state / invariants | `InventoryLotState` hold/quarantine/grade/residue fields, apiary withdrawal; `assertCommunity` and food-safety invariants validate the neighbour and lot state |
| Observation / alerts | refusal `code` + `enablingTool`; `get_food_safety_status` / `get_inventory`; `get_community` for neighbour list |
| Ledger / NAV | refusal posts nothing; successful trade posts `other_income`/`cash` (or `charity` for cash gifts); the blocked lot keeps its book value until a lawful disposal/sale |
| Exact source symbols | `neighbourSaleBlock`, `sharedOutletLotBlock`, `lotConsumptionBlock`, `refusedLotDisposal`, `gradedLotSaleGate`, `finishedGoodSaleGate` |
| Evidence class | source-verified; no runtime probe |

## Traced gaps

- **NSC6-06 (Low, new): `WITHDRAWAL_ACTIVE` enabling tool is prose.** In `neighbourSaleBlock`, both the graded-lot branch and the finished-good branch return `enablingTool: 'wait for source herd withdrawal to end'` when the code is `WITHDRAWAL_ACTIVE` (`engine/community.ts:419-437`). That is not a provider-visible tool, so an agent following the disclosed next step cannot call it. `get_food_safety_status` or `manage_livestock` would be callable/actionable alternatives.
- **Scope note (not a defect):** the direct/CSA channels (`sell_direct`, `markets` domain) are gated by their own persisted channel standing (`buyerStandingBlock` + `marketSalePaths.counterpartyStanding`), not by `neighbourSaleBlock` or community standing. The community neighbour block therefore covers the neighbour trade/co-op/donation outlets; the "sales a neighbour can block" claim holds for `trade_with_neighbour` and `deliver_to_coop`.
- **Resolved NSC-01 not re-reported:** `deliver_to_coop` passes the persisted `lot` to `neighbourSaleBlock` (`tools/registry/community.ts:597`), so the earlier missing-lot hole is closed.

## Findings referenced

- NSC6-06 (Low): `neighbourSaleBlock` `WITHDRAWAL_ACTIVE` enabling tool is prose, not a tool.

