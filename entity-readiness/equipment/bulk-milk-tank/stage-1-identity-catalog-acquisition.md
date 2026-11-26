# Stage 1 — Identity, catalog and acquisition

**Gate result: Partial.** Catalog identity, prices and 14-day lead are exact and `buy_machine` is cash-accurate and idempotent; specialist-domain gating, the lease-return path and the persisted `leased` flag are missing. A lease becomes a permanent, unflagged fleet asset.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| One `bulk_tank` entry, name "Bulk milk tank (2000 L)", `kind: specialist`, `tier: T1`, `capabilities: ["construct"]` | committed-artifact + source-verified | `src/farmbench/catalog/data/equipment.json:854-879`; `src/farmbench/catalog/equipment.ts:87-125` (`MachineSchema`) | Exposed |
| 2,200,000¢ new / 1,100,000¢ used / 50,000¢ lease / 14-day lead | committed-artifact | `equipment.json:868-877`; `src/farmbench/engine/machinery.ts:348-365` (`equipmentLeadTimeDays`) | Exposed |
| `parseEquipmentCatalog` rejects duplicate ids and validates operations | source-verified | `equipment.ts:164-197`, `:170-176` | Exposed |
| `buy_machine` debits cash once, used arrives condition 58 / 2,000 h | source-verified | `src/farmbench/tools/registry/machinery.ts:309-504`, `:434-445`; `src/farmbench/engine/equipment-acquisition.ts:17-44`; `src/farmbench/engine/machinery.ts:335` (`USED_MACHINE_CONDITION`) | Executed, Settled |
| Activation waits until `availableYearIndex`/`availableDay` | source-verified | `machinery.ts:426-462`; `src/farmbench/engine/machinery.ts:379-398` (`machineDelivered`) | Reachable |
| Lease posts month 1 and schedules 11 payments but never returns the asset or persists `leased: true` | source-verified | `src/farmbench/tools/registry/machinery.ts:683-837` (machine literal `:785-811`); `src/farmbench/engine/finance/obligations-night.ts:335-382` | Effective, Settled — **fails** |
| Auction refuses leased machines via `machine.leased === true`, a flag the lease tool never sets | source-verified | `src/farmbench/tools/registry/machinery-auction.ts:44-50` vs `machinery.ts:819-836` | Effective — **fails** |
| No specialist-domain availability predicate on buy/lease/configure | source-verified | `machinery.ts:309-315`, `:683-689`; `src/farmbench/tools/registry/machinery-configure.ts:19-28` (no `available` field); `src/farmbench/tools/registry.ts:498-517` | Reachable — **fails** |
| `leaseMachineCostCents` = monthly × months | source-verified | `equipment-acquisition.ts:71-76` | Effective |
| NAV counts machine `resaleValueCents`; leased tank carries 0 | source-verified | `src/farmbench/engine/scoring.ts:461-462` | Settled |

## Full trace

**Public tool / exact schema.** `buy_machine` (`machinery.ts:309`, domain `machinery`, phase `M/A/E`, order 44). Provider-facing schema is generated from `src/farmbench/tools/input-schema-fallbacks.json` keys `['action','equipmentId','equipment_id','financed','machineId','machine_id','used', …]` plus `dry_run` (`src/farmbench/tools/registry.ts:243-256`, `:380-429`, `:586-643`). The handler also reads `options`/`optionIds`/`option_ids` (`machinery.ts:141`) — **absent from the provider schema** (BT-09). `lease_machine` (`machinery.ts:683`, order 68) exposes `equipmentId`, `machineId`, `used`-less lease options; same option-key gap. Readback `get_machinery_status` (`machinery.ts:184-304`) reports condition, hours, delivery, resale basis.

**Registration / availability predicate.** Single entry each; `TOOL_BY_NAME` throws on duplicates (`registry.ts:432-441`). `availableToolsForState` filters phase + `available`/`prerequisite` (`registry.ts:498-517`); machinery entries declare no `available`, so they are visible even with no fleet/domain. `providerVisibleTools` excludes placeholders only (`registry.ts:520-522`); none of these are placeholders.

**Handler.** `buy_machine` resolves catalog equipment, validates options, computes cost and lead, checks `DUPLICATE_MACHINE` and `INSUFFICIENT_CASH`, optionally issues an equipment term loan, posts an `equipment`/`cash` balanced entry via `applyEffects`, then calls `buyMachine(..., cashAlreadyPosted: true)` (`machinery.ts:315-505`). Used branch stamps `condition: USED_MACHINE_CONDITION (58)`, `engineHours: 2000`, `fullConditionValueCents = used_price`, resale `= used × 58%` (`:434-445`). `lease_machine` posts month-1 `rent`/`cash`, schedules months 2–12, and creates the machine with `purchaseCostCents:0`, `resaleValueCents:0`, `fullConditionValueCents:0` (`:741-811`).

**Engine mutation.** `buyMachine` appends to `state.machinery.machines`, records purchase basis through `recordPurchaseBasis`, and (unless `cashAlreadyPosted`) debits `finance.cashCents` (`equipment-acquisition.ts:17-44`). `machineDelivered` gates binding on `availableYearIndex/availableDay` (`machinery.ts:379-398`); a new tank ordered on day 1 is unavailable until day 15; a used tank is immediate.

**Scheduler / Night caller.** `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts:144`) runs after `livestock` in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26-43`); Night lease settlement is `machineryLeaseNight` (`obligations-night.ts:335-382`) inside `createFinanceSystem`.

**Persisted state + invariants.** Machine fields live in `state.machinery.machines`; `assertStateInvariants` checks unique machine ids and non-negative integer sweeps (`lat.md/invariants.md` → `src/farmbench/engine/state/invariants.ts`). **No invariant requires a leased machine to be returned at expiry**, and no `leased` field is written by the lease tool.

**Observation / alert.** `get_machinery_status` publishes `delivered`, `availableDay`, `condition`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents` (`machinery.ts:239-300`); `deliveryQueuePosition` is returned by buy/lease (`machinery.ts:169-175`). No specialist-role or lease-expiry alert is published.

**Ledger / NAV settlement.** Buy: `equipment` debit / `cash` credit once (`:463-483`). Lease: `rent` debit / `cash` credit monthly (`:741-758`, `obligations-night.ts:352-373`). `scoreFarmRun` adds `resaleValueCents` (`:461`), so a leased tank contributes 0 NAV; no lease liability is booked for machinery leases.

**Evidence class:** all rows `source-verified` except the catalog value rows, which are `committed-artifact` (dated data, not a runtime proof). No `runtime-probed` evidence exists for this stage.

## Findings

- **BT-03 (High)** — leased tank never returned and `leased` never persisted; `LEASED_MACHINE` auction guard is dead. Fix: stamp `leased: true`, `leaseExpiryYearIndex/Day` on the machine at `machinery.ts:785-811`, and remove the asset in `machineryLeaseNight` (`obligations-night.ts:335-382`) at expiry.
- **BT-09 (Medium)** — provider schema for `buy_machine`/`lease_machine` omits `options`/`optionIds`/`option_ids` read by `parseAcquisitionOptions` (`machinery.ts:141`).
- **BT-14 (Low)** — no specialist-domain availability predicate; any agent can buy a specialist T1 asset without role gating.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-03 | Lease a tank on day 1; at day ~331 the night finance pass removes the machine and stops further rent; `list_machine_auction` refuses the leased tank with `LEASED_MACHINE`. | Lease a tank and leave the fleet untouched past expiry: machine still present, no `leased` field, no return notice, auction guard never fires — current behavior. |
| BT-09 | Schema export includes `options`; a native tool call with `options:["guidance_rtk_kit"]` validates and prices the kit. | Current closed schema rejects `options` at validation while the handler would accept it. |
| BT-14 | A non-specialist agent is rejected with `SPECIALIST_REQUIRED` naming the enabling tool. | Current agent buys the T1 specialist with no role check. |
