# 2 Acquisition — solo

Evidence: source-verified. Runtime not probed.

| Tool | Registration/availability | Handler → mutation | Night/scheduler caller | Persisted/ledger | Verdict |
|---|---|---|---|---|---|
| `order_input` `tools/registry/inputs.ts:158` | phase per registry; generated schema | `placeInputOrder`/`macroAdjustedUnitPriceCents`/`supplierOrderFill` (lat `machinery-labor#Inputs and upkeep`); refuge gate `refugeOrderGate` at dispatcher/tool boundary | delivery via input-market tick | cash debit, pendingInputs in observation (lat `tools#Observations`) | Pass |
| `buy_machine` `tools/registry/machinery.ts:820`; `lease_machine:1653` | M/A/E | `engine/equipment-acquisition.ts#buyMachine/#leaseMachineCostCents` (lat) | `createMachinerySystem` night pass; `machineDelivered` gates capacity (`capacity.ts:400`) | machine fleet → `capacityResourcesForState` serviceable count `:394-401`; NAV via resale basis | Pass |
| `hire_contractor` `tools/registry/machinery/hire-contractor.ts:190`, `available: externalLaborAllowed` | Hidden only if `runConfig.allowExternalLabor===false` (`registry.ts:757`, `labour-management.ts:154-156`); **default true** | `bookContractor` pool (`contractor-capacity.ts`, lat `machinery-labor#Contractor capacity`); immediate harvest/spray/till have real field effect, baling/hauling/trucking recorded-only (description `:196`) | `settleDueContractorBookings` defers unperformed work (lat `scheduler#Contractor service contracts`) | crew-days pool 24/40/60/12 by service; cancellation 25% | **Partial — SOLO-V6-03**: custom work is external labour; persona compliance depends on runConfig/voluntary abstention, not an agent-side lock |
| `get_contractor_market` `machinery.ts:1918` | read | quote view, no mutation | — | — | Pass (discovery only) |

Specific defect: `hire_contractor` till on saturated soil returns `enablingTool:'rest_until_fit'` for non-saturated trafficability reasons (`hire-contractor.ts:307-318`), but `rest_until_fit` is available only when owner unavailable (`tools/registry/labor.ts:846-850`). A fit solo owner following the hint hits a dead tool. → SOLO-V6-04 (Low). Owner installation/operating hours: no direct owner-hour charge in buy/lease entries traced; operating hours flow through scheduler orders (stage 3), inputs through inventory/refuge gates.
