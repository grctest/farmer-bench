# Stage 2 — Acquisition: cash, lease, 35-day lead, custom hire, used condition

**Stage verdict:** Partially functional (`PH2-009`, `PH2-013`, `PH2-014`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `buy_machine` debits 6,800,000¢ once via balanced `equipment`/`cash` posting; unique machine id | `tools/registry/machinery.ts#buy_machine:309-506` (cost `:352-355`, duplicate `:359-363`, posting `:463-480`, `buyMachine ... cashAlreadyPosted: true` `:481-483`); `engine/equipment-acquisition.ts#buyMachine:17-44` | `source-verified` | Executed / Settled | Pass |
| 35-day lead recorded and enforced at activation | `tools/registry/machinery.ts:355,426-429,453-461`; `engine/machinery.ts#equipmentLeadTimeDays:348-365`, `#machineDelivered:390-398`; `tools/registry-work-order-activation.ts:129-141` | `source-verified` | Reachable | Pass — day 1 + 35 = day 36, before Aug 15 lift window (source arithmetic) |
| Lease posts 153,000¢ month 1 and schedules 11 monthly `lease_payment` rows; 12× total exposed as data | `tools/registry/machinery.ts#lease_machine:683-840` (`:705-712`, `:741-758`, `:763-779`, `:823`); `engine/equipment-acquisition.ts#leaseMachineCostCents:71-76` | `source-verified` | Settled | Partial — `PH2-014` (Low): helper is display-only, not the ledger charge |
| Used condition 58 / 2000 h lowers price, lowers `machineWorkRateFactor`, raises `breakdownHazard` | `catalog/data/equipment.json` (used 3,570,000); `engine/machinery.ts#USED_MACHINE_CONDITION:335`, `#machineWorkRateFactor:214-221` (0.8–0.9 band), `#breakdownHazard:201-211`; minted at `tools/registry/machinery.ts:434-445` | `source-verified` | Effective | Pass for rate/hazard; minted resale basis bypasses realistic appraisal (`PH2-013`, Low) |
| `assertStateInvariants` balances cash/asset/liability after acquisition | `engine/state/invariants.ts:795-805,896-905`; `engine/tick.ts:102-104`; `engine/ledger.ts#postLedgerEntry` | `source-verified` | Durable | Pass |
| Custom-hire alternative is real and priced from state | `tools/registry/machinery.ts#get_contractor_market:845-884`, `#hire_contractor:888-1427`; `engine/contractor-capacity.ts#bookContractor`, `#contractorQuotedRateCents`; `applyCropWorkOrderCompletion` at `:1271-1278` | `source-verified` | Reachable / Effective | Pass — `combine_harvest` on a mature field books a real crop completion; `availableToolsForState:508-512` permits it when `allowExternalLabor !== false` |
| Hiring the harvester out pays only for performed work | `tools/registry/finance.ts#post_custom_offer:1560-1613`, `#record_ancillary_income:1616-...` (`rateCents × units`, no machine/work-order seam); no `hire_out_machine` tool | `source-verified` | Effective | **Fail — `PH2-009` (Medium)** |

## Full end-to-end trace

- **Public tool / exact schema:** `buy_machine` (`action='buy'`, phase `M/A/E`, generated closed schema with `equipmentId`, `used`, `financed`, `machineId`, `options`); `lease_machine` (`action='lease'`, same phase/schema family); `get_contractor_market` (`phase='*'`); `hire_contractor` (schema keys `service`, `operation`, `fieldId`, `acres`, `startDay`, `bookOnly`, `rateCentsPerAcre`, `boundaryId`, `grade`, all in `tools/input-schema-fallbacks.json#hire_contractor`); `post_custom_offer` / `record_ancillary_income` (finance domain).
- **Registration / availability predicate:** all in `machineryToolEntries`/`financeToolEntries`; one registration each; provider-visible; no phase lock outside M/A/E for buy/lease; `hire_contractor` gated by `externalLaborAllowed` (`engine/labour-management.ts:128-130`).
- **Handler:** `buy_machine` validates catalog id, options, cash and lead, posts ledger, calls `buyMachine`; `lease_machine` posts month 1, schedules months 2–12; `hire_contractor` quotes from seed/reputation and books capacity, applying a synthetic harvest completion for mature fields.
- **Engine mutation:** `state.machinery.machines` append (buy `:430-462`, lease `:785-811`), `state.scheduled` lease rows, `state.finance.cashCents` from ledger; `state.workOrders` contractor order `:1369-1401`.
- **Scheduler / Night caller:** `machineDelivered` gate in activation and scheduler; `applyDeliveryNotices` (`engine/machinery-system.ts:843-860`) emits `MACHINE_DELIVERED` at Night; `finance/obligations-night.ts` settles lease rows.
- **Persisted state + invariants:** unique machine IDs, non-negative integer money, balanced ledger; contractor bookings bounded by `FOUNDATION_BOUNDS.maxContractorTerms`.
- **Observation / alert:** `get_machinery_status` contractor quotes (`:206-233`) and `delivered`/`availableDay` fields (`:249-255`); delayed `NOTICE-*` delivery notice.
- **Ledger / NAV settlement:** equipment debit/cash credit on buy; rent debit/cash credit on lease; contractor_expense debit/cash credit on hire; machinery resale bucket in `scoring.ts:461-462`.
- **Callers / rollback / duplicates / units:** `INSUFFICIENT_CASH`, `DUPLICATE_MACHINE`, `LEASE_UNAVAILABLE`, `USED_UNAVAILABLE`, `UNKNOWN_SERVICE`, `CAPACITY_EXCEEDED` return unchanged state; integer cents enforced. No runtime probe.

## Finding references

- `PH2-009` — custom-work income detached from harvester work (Medium).
- `PH2-013` — used-unit resale mint bypasses realistic appraisal (Low).
- `PH2-014` — `leaseMachineCostCents` display-only (Low).
