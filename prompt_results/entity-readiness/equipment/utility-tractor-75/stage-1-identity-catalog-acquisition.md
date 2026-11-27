# Stage 1 — Identity, catalog and acquisition

**Stage verdict:** Functional (with a used-unit NAV-basis caveat, `UT75-010`). All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Catalog ID/name/tier/power/capability/prices/lead/tank/rate | `catalog/data/equipment.json` `machines[id=utility_tractor_75]`; schema `catalog/equipment.ts:87-125` | `source-verified` | Exposed | Pass — `utility_tractor_75`, "Utility tractor (75 hp)", `kind: tractor`, `tier: T1`, `power_hp: 75`, `mount: self_propelled`, `capabilities: ["transport_machine"]`, `purchase_price_cents 2,800,000`, `used_price_cents 1,470,000`, `lease_cents_per_month 63,000`, `lead_time_days 0`, `fuel_capacity_l 70`, `fuel_l_per_hour 7`, `working_speed_kph 30` |
| Catalog loads once, validates, operation graph covered | `catalog/equipment.ts#parseEquipmentCatalog:164-197`, `#validateMachine:200-221`, `#assertNoOrphanImplements:224-242`, `#assertOperationCoverage:245-266`, `#loadEquipmentCatalog:156-161` | `source-verified` | Exposed | Pass — duplicate IDs rejected (`:171-176`); `transport_machine` is in `EQUIPMENT_OPERATIONS:8-29`; T1/75 hp accepted (T1 power positive, `mount=self_propelled` so required_power rule `:211-215` not triggered) |
| `get_machinery_status` discloses condition/hours | `tools/registry/machinery.ts:184-305` (fields `condition:239-243`, `engineHours:243`, `hoursUntilService:245-246`, `grounded:248`, `resaleValueCents:291`, `saleQuoteCents:294`) | `source-verified` | Observable | Pass (but see `UT75-002` for inverted `coldStartRiskPct` at `:279-281`) |
| `buy_machine` new/used/lease price enforcement | `tools/registry/machinery.ts#buy_machine:309-506`; cost at `:352-355`, used condition/hours at `:434-436`, effects posting at `:463-483` | `source-verified` | Executed / Effective | Pass — new `2,800,000 + options`; used `1,470,000 + options`; `used ? USED_MACHINE_CONDITION(58) : 100`, `engineHours 2000`; 0-day lead via `equipmentLeadTimeDays` (`engine/machinery.ts:348-365`) |
| Used mint is not caller-valued | `tools/registry/machinery.ts:333-355,434-445`; `engine/machinery.ts#USED_MACHINE_CONDITION:335` | `source-verified` | Effective | Pass — no caller `condition`/`engineHours` args; `machineId` caller-supplied but uniqueness checked at `:359-362` |
| Lease recurs; cost state-derived | `tools/registry/machinery.ts#lease_machine:683-840` (month 1 posted `:741-758`, months 2-12 scheduled `:763-779`); `engine/finance/obligations-night.ts#machineryLeaseNight:335-380`; `engine/equipment-acquisition.ts#leaseMachineCostCents:71-76` | `source-verified` | Settled / Effective | Pass — `63,000` base + options/12 monthly, recurring `lease_payment` items posted once each at Night |
| Cash/inventory/NAV post once | `engine/equipment-acquisition.ts#buyMachine:17-44` (`cashAlreadyPosted` at `:24,34-39`), `#sellMachine:47-68`; `engine/effects.ts#applyEffects:104-115` recomputes cash from ledger; `engine/ledger.ts#postLedgerEntry:132-192` | `source-verified` | Settled | Pass — one balanced `equipment`/`cash` posting, asset added once, `finance.cashCents` ledger-derived |
| Invariants cover machines | `engine/state/invariants.ts:795,842,896-902`; `engine/state/invariants-extra.ts#assertConditions:644-669`; `engine/scoring.ts:461-462,549,571` | `source-verified` | Durable | Pass — unique machine IDs, non-negative safe-integer money, condition 0..100, resale in NAV machinery bucket |

## Full end-to-end trace

- **Public tool / exact schema:** `get_machinery_status` (`action: status`, `phase: '*'`, generated closed schema, no required args); `buy_machine` (`action: buy`, `phase: M/A/E`, generated schema admits `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, `options`/`optionIds`/`option_ids` — see `tools/input-schema-fallbacks.json#buy_machine`); `lease_machine` (`action: lease`, same phase/schema family). Dispatch validation: `runner/tool-validation.ts#validateToolArgs:39-71`; alias normalization `tools/registry-types.ts#normalizeToolArgKeys:276-282` applied at handler (`runner/dispatcher.ts:1384-1389`).
- **Registration / availability:** exactly one entry each in `TOOL_REGISTRY` via `tools/registry.ts#machineryToolEntries:169` (uniqueness asserted at `:432-441`); `providerVisibleTools:520-522` includes them (no `placeholder`); `availableToolsForState:498-517` applies no machinery-specific `available`/`prerequisite` (all three always reachable in M/A/E).
- **Handler:** `buy_machine`/`lease_machine` above; `get_machinery_status` read-only.
- **Engine mutation:** `buyMachine` (`engine/equipment-acquisition.ts:17-44`), `recordPurchaseBasis` (`:29-43`), machine record minted at `:430-462`; lease machine record `:785-811`.
- **Scheduler / Night caller:** acquisition is synchronous (no scheduler dependency); 0-day lead means `machineDelivered` true immediately (`engine/machinery.ts#machineDelivered:389-398`); lease payments run at Night (`machineryLeaseNight:335-380`).
- **Persisted state + invariants:** `state.machinery.machines`, `state.finance.cashCents`, `state.scheduled` (lease), ledger postings; checked by `assertStateInvariants` hub.
- **Observation / alert:** status fields above; `MACHINE_DELIVERED` notice for lead-time arrivals (`engine/machinery-system.ts#applyDeliveryNotices:843-860`); `NOTICE-EQUIPMENT-*` at `:354-372`.
- **Ledger / NAV settlement:** `equipment` debit / `cash` credit on buy; `rent` debit / `cash` credit on lease; machinery resale summed in `scoreFarmRun` (`engine/scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** no duplicate registrations; rejection paths (`UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `INSUFFICIENT_CASH`, `DUPLICATE_MACHINE`, `LEASE_UNAVAILABLE`) return unchanged `state`; integer cents via `assertSafeInteger`; hours/condition are numbers bounded by schema/invariants. Source-only: rollback success path not runtime-probed.

## Finding references

- `UT75-010` — used-unit resale minted with simple condition math instead of `realisticResaleValueCents`, overstating NAV at acquisition (Medium).
- `UT75-002` — status cold-start readout inverted (High; see stages 4/8).
