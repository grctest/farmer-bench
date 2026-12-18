# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (economic caveat BT-USED-NAV tracked in `findings-and-fixes.md`).

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — exactly one registry entry, correct phase/domain, provider-visible, exported schema | source-verified | `tools/registry/machinery.ts#machineryToolEntries` registers `buy_machine` once at order 44 (`phase: 'M/A/E'`, `domain: 'machinery'`), `lease_machine` at 68, `sell_machine` at 1460. `tools/registry.ts#TOOL_REGISTRY` (844) sorts all groups and throws on duplicate names (908–915); `#providerVisibleTools` (968) and `#exportToolSchemas` (1157) expose the single entry. `configureToolEntries` is a re-export alias of `configureMachineToolEntry` (machinery.ts:103), not a second registration. |
| Exposed — schema admits every handler argument/alias | source-verified | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (1365–1375) adds `options`, `optionIds`/`option_ids`, `recommendationId`, `used` to `buy_machine`; `#fallbackArgKeysFor` merges snake aliases; `registry.ts#withRequiredArgs`/`canonicalizeProviderSchema` finalize the provider schema. COMMON-06 is resolved here — `recommendationId` is present and normalized. |
| Reachable — catalog + tier + cash + lead | source-verified | `buy_machine` handler (registry/machinery.ts:837–1161) resolves the catalog row from `context.catalog`, applies `machineTierAllowedFor` (`engine/equipment-acquisition.ts#33`; T1 is always admitted), rejects `UNKNOWN_EQUIPMENT`/`USED_UNAVAILABLE`/`UNKNOWN_EQUIPMENT_KIND`, checks `LEAD_TIME_EXCEEDS_HORIZON` (972–985), `INSUFFICIENT_CASH` (1146) and owner-hours cap (1046). `availableToolsForState` (registry.ts:1054) admits machinery tools by phase/domain with no hidden-state prerequisite. |
| Executed — dispatcher normalization and idempotency | source-verified | `runner/dispatcher.ts#invokeToolCore` (1084) applies `normalizeToolArgKeys` (1361) and `validateToolArgs` (1362) before `tool.invoke`; invariants run post-invoke (1620). Buy replays from `equipment_order:` marker (machinery.ts:916–957) with `idempotentReplay: true`; caller `machineId` is echoed as ignored, ids come from `nextMachineId`. |
| Executed — engine mutation, cash once, activation after lead | source-verified | `applyEffects` posts a single balanced `equipment`/`cash` pair (machinery.ts:1250–1267); `engine/equipment-acquisition.ts#buyMachine` (48) adds the machine with `cashAlreadyPosted: true` so cash is not debited twice. `leadTimeDays = equipmentLeadTimeDays(equipment)` = 14; `availableYearIndex`/`availableDay` stamped (1157–1161, 1229–1237); `engine/machinery.ts#machineDelivered` (710) gates binding until the ordinal is reached. Used units have `leadTimeDays = 0` and mint at condition 58 / 2,000 h (1169–1171). |
| Executed — lease is not a free permanent asset or duplicate | source-verified | `lease_machine` (registry/machinery.ts:1681+) prices 12 months from `leaseMachineCostCents` (equipment-acquisition.ts:102): month 1 now, 11 scheduled; `leased: true`, `resaleValueCents = 0` via `realisticResaleValueCents` (machinery.ts:585), `fullConditionValueCents` = 12× monthly; `repossessExpiredLeases` (machinery-system.ts:1612+) removes it at `leaseExpiryYearIndex/Day`; auction/sale refuse leased kit. Both buy and lease reject a second `equipmentId` with `DUPLICATE_EQUIPMENT` (963, 1759). |
| Effective — 2,200,000¢ / 1,100,000¢ / 50,000¢ / 14 d | committed-artifact + source-verified | `catalog/data/equipment.json` line 973: `purchase_price_cents 2200000`, `used_price_cents 1100000`, `lease_cents_per_month 50000`, `lead_time_days 14`, `capabilities ['construct']`, `milk_capacity_l 2000`, `kind specialist`, `tier T1`. `catalog/equipment.ts#parseEquipmentCatalog` (191) rejects duplicate ids and validates operations (8–30 includes `construct`). |
| Observable / recoverable | source-verified | Rejection codes `UNKNOWN_EQUIPMENT`, `TIER_NOT_QUALIFIED` (with `enablingTool: manage_workforce`), `INSUFFICIENT_CASH` (with `borrow_operating_line`), `DUPLICATE_EQUIPMENT` (with `sell_machine`), `LEAD_TIME_EXCEEDS_HORIZON` (with `availableDay`), `STALE_ADVICE`/`UNKNOWN_ID` for `recommendationId` (1005–1044); `NOTICE-MACHINE-DELIVERED` emitted by `engine/machinery-system.ts#applyDeliveryNotices` (2233). |
| Settled / durable | source-verified | `engine/ledger.ts#postLedgerEntry` posts the once-balanced pair; `recordPurchaseBasis` stamps tax basis; `engine/scoring.ts` machinery NAV fold (780) reads `machine.resaleValueCents`; `engine/tick.ts#runTick` (83, invariants 117) and `assertStateInvariants` preserve the asset across tick/phase/year boundaries. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One `bulk_tank` entry with correct prices/lead/capacity | committed-artifact | `equipment.json:973`; `equipment.ts#parseEquipmentCatalog` |
| Buy debits cash once and activates after 14 days | source-verified | `registry/machinery.ts:1250–1267`; `equipment-acquisition.ts#buyMachine`; `machinery.ts#machineDelivered` |
| Used arrives at condition 58 / 2,000 h | source-verified | `registry/machinery.ts:1169–1196`; `machinery.ts#USED_MACHINE_CONDITION` (654) |
| T1 needs no extra certification; T2/T3 gated | source-verified | `equipment-acquisition.ts#machineTierAllowedFor` |
| Lease is 12 paid months, cannot be sold/auctioned, repossessed | source-verified | `registry/machinery.ts:1681+`; `machinery-system.ts#repossessExpiredLeases` |
| Schema admits `recommendationId`/`used`/option aliases | source-verified | `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` |

## Findings and notes

- **BT-USED-NAV** (Medium, open): a used unit is minted at ~574,200¢ NAV against a 1,100,000¢ price — a deliberate anti-flip haircut documented in `engine/transaction-friction.ts#appraisalResaleCents`, not a double-post. See `findings-and-fixes.md`.
- No `placeholder`/shadow registration, no duplicate catalog entry, no caller-forged machine id.

**Resolved since prior audit:** COMMON-06 (`recommendationId` absent from closed `buy_machine` schema) is resolved by the fallback alias table cited above; do not re-report as open.

Back to [pack index](README.md).
