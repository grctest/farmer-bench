# Stage 2 — Acquisition and distinctness

**Stage verdict: Fully functional** (with an economic caveat tracked as FRK-USED-NAV in `findings-and-fixes.md`). Evidence class: **source-verified**. No runtime probe.

Public tools/actions: `buy_machine` (order 44, `machinery`, phase `M/A/E`), `lease_machine` (order 68, `machinery`, `M/A/E`), `sell_machine` (order 45, `machinery`, `M/A/E`). All are single entries in `machineryToolEntries` and provider-visible (no placeholder/agentSafe gate). Schemas are generated closed fallbacks; `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (line 1365–1375) merges handler keys into `fallbackArgKeysFor` (line 1401–1410), so `used`, `options`/`optionIds`/`option_ids` and `recommendationId` are admitted (COMMON-06 resolved). Availability: `M/A/E`, cash-dependent inside the handler, no `available` predicate hiding the tools.

Handlers:
- `buy_machine` invoke (`machinery.ts:837–1220`). It looks up the catalog row by caller `equipmentId` (line 839–852) — the prices come from the catalog, never a caller label. `used = input['used'] === true`; used price from `equipment.used_price_cents` (line 866–876). `costCents = used ? usedPrice : purchase_price_cents` plus factory-option price (line 890–892). `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` (line 893), so forks' published 0-day lead is honored and used/leaded purchases are yard-immediate. Machine id is issued from `nextMachineId(state)`; a caller `machineId` is echoed in `ignoredArgs` (line 902–915). Tier gate `machineTierAllowedFor` (line 853) is permissive for T1. Duplicate acquisition per equipment id is refused `DUPLICATE_EQUIPMENT` (line 963–969). New order past horizon refused `LEAD_TIME_EXCEEDS_HORIZON` (line 970–985). Insufficient cash → `INSUFFICIENT_CASH` with `borrow_operating_line` (line 1146–1156). `recommendationId` validated against a persisted, unexpired, matching `get_advice` read (line 999–1045).
- Distinct mint (line 1162–1196): `fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`; used machine stamps `condition: USED_MACHINE_CONDITION` (58, `machinery.ts#USED_MACHINE_CONDITION` line 654), `engineHours: 2000`, `lastServiceEngineHours: 2000`, `winterExposureEligible: true`, `fullConditionValueCents: fullConditionBasisCents`, and `resaleValueCents: used ? realisticResaleValueCents(...) : costCents`. New unit stamps condition 100, hours 0, resale = price. Loader-family fuel seam via `loaderFuelStamp(equipment)` (line 136–151) gives the forks a 70 L tank (`defaultFuelCapacityL('loader')`, `machinery.ts#defaultFuelCapacityL` line 1534–1549) because its catalog `fuel_capacity_l` is null.
- `lease_machine` invoke (`machinery.ts:1687–1940`): monthly from `equipment.lease_cents_per_month` (4,400), `leaseMachineCostCents` is the single authority (line 1742–1745, `equipment-acquisition.ts#leaseMachineCostCents` line 102), month 1 posted, months 2–12 scheduled (line 1832–1852), expiry stamped, `leased: true`, `resaleValueCents: 0`, `fullConditionValueCents = 12 × monthly`. Leased kit cannot be sold/auctioned (`sell_machine` line 1478, `list_machine_auction` line 50).
- Engine ownership helpers `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (line 48), `#sellMachine` (line 78) and `#leaseMachineCostCents` (line 102) mutate machine arrays and cash; `buyMachine` checks cash unless `cashAlreadyPosted` and calls `recordPurchaseBasis`; `sellMachine` filters by `machineId` (no label forgery possible — only owned records are removed).

Caller-proof: prices are catalog-derived; caller `priceCents`/`machineId` labels are ignored/echoed; used condition/hours are constants, not arguments; there is no path that adds `skid_loader_forks` to state without paying (or leasing) through these handlers.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | buy/lease/sell single registrations, provider-visible, handler keys admitted by schema fallback |
| Reachable | PASS | `M/A/E`; no hidden prerequisites; T1 allowed from opening |
| Executed | PASS | catalog lookup → cost/lead computation → `buyMachine`/`leaseMachineCostCents`/`sellMachine` → owned machine array |
| Effective | PASS | distinct `machineId`/`equipmentId`; new 100/0 h, used 58/2000 h, lease `leased: true` |
| Observable and recoverable | PASS | `UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `INSUFFICIENT_CASH`+`borrow_operating_line`, `DUPLICATE_EQUIPMENT`+`sell_machine`, `TIER_NOT_QUALIFIED`+`manage_workforce` |
| Settled and durable | PASS | ledger purchase basis, lease schedule, equipment account; invariants at dispatcher (line 1620); NAV sums each machine separately (stage 8) |
| Repeatable and economical | NOT VERIFIED | source-only; used NAV caveat FRK-USED-NAV; no 365-day run |

## Trace

`TOOL_REGISTRY` → `availableToolsForState` (`M/A/E`, domain machinery present) → `invokeTool` → `buy_machine`/`lease_machine` handler → `equipment.json` catalog lookup → `buyMachine`/`leaseMachineCostCents` → `state.machinery.machines` + ledger/scheduled → dispatcher `assertStateInvariants` → `get_machinery_status` and `computeNav` read persisted records. No scheduler/Night caller for acquisition itself; lease payments and expiry run at Night via the machinery/finance systems. Evidence class: **source-verified**.

Back to the [pack index](README.md).
