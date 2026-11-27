# Stage 1 — Identity, catalog and acquisition

**Verdict:** Partially functional. `grain_header_20ft` resolves as a distinct 6.1 m combine-mounted header with six-crop scope and three distinct price fields; the 7-day lead produces a dated delivery gate. The published 800000¢ opening resale is **not** the persisted value.

## Persona basis
Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Header opening condition 60 per catalog. Evidence: source-verified + committed-artifact; arithmetic from source.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + schema | `buy_machine` (`tools/registry/machinery.ts:309-505`); generated schema keys `equipmentId/equipment_id`, `machineId/machine_id`, `used`, `financed`, `optionIds` in `tools/input-schema-fallbacks.json` (`buy_machine`) | source-verified |
| Registration / availability | `TOOL_REGISTRY` uniqueness asserted (`tools/registry.ts:380-441`); `availableToolsForState` phase `M/A/E` (`tools/registry.ts:498-517`); `providerVisibleTools`/`exportToolSchemas` (`:520-522`, `:586-609`) | source-verified |
| Handler | `buy_machine` invoke: catalog lookup `:317-330`, used/new price `:333-354`, lead time `:355`, duplicate machine id `:359-363`, financed path `:364-417`, cash check `:418-424`, machine record `:430-462`, posting `:463-480`, `buyMachine(..., cashAlreadyPosted:true)` `:481-483` | source-verified |
| Engine mutation | `engine/equipment-acquisition.ts#buyMachine`; `applyEffects` posts equipment debit/cash credit once (`engine/effects.ts#applyEffects`) | source-verified |
| Scheduler / Night | `machineDelivered` gate consumed at activation (`engine/scheduler/machine-capability.ts:93-104`) and capacity (`engine/scheduler/capacity.ts:65,91`); tick system `machinery` in `engine/tick.ts:35` | source-verified |
| Persisted state + invariants | `machine.machineId`, `equipmentId`, `condition`, `resaleValueCents`, `fullConditionValueCents`, `availableDay/availableYearIndex`, `leadTimeDays` (`machinery.ts:430-462`); unique machine IDs + non-negative resale in `engine/state/invariants.ts:795,896-902` | source-verified |
| Observation / alert | `get_machinery_status` publishes `headerId`, `resaleValueCents`, `fullConditionValueCents`, `conditionAtResaleCents` (`tools/registry/machinery.ts:184-300`); pending deliveries via observation `pendingInputs`-style view (`engine/observe.ts`) | source-verified |
| Ledger / NAV settlement | Equipment/cash post `machinery.ts:463-480`; scoring machinery bucket sums `machine.resaleValueCents` (`engine/scoring.ts:461-462,510,549`) | source-verified |
| Catalog identity | `catalog/equipment.ts#parseEquipmentCatalog` (`:164-196`) validates unique IDs, starting fleet references, orphan implements; `validateMachine` enforces `kind==='header' ⇒ mount==='combine'` (`:201-204`) | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Exactly one `grain_header_20ft` entry, distinct from `corn_header_8row` | `catalog/data/equipment.json:658-690` vs `:692-717`; duplicate-ID throw `catalog/equipment.ts:171-174` | committed-artifact + source-verified | Exposed | PASS |
| Name "Grain header (20 ft)", kind `header`, mount `combine`, width 6.1 m | `equipment.json:658-665` | committed-artifact | Exposed | PASS |
| Six-crop scope soybean/winter_wheat/oats/barley/canola/dry_bean | `equipment.json:676-683` | committed-artifact | Effective | PASS |
| 2,800,000 / 1,470,000 / 63,000 are distinct fields, not aliases | `equipment.json:672-674` (`purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`) | committed-artifact | Exposed | PASS with label caveat (F-09): 63,000 is a **monthly** lease over 12 months (`tools/registry/machinery.ts:683+`), not "daily hire"; 1,470,000 is used price, not "replacement/finance". |
| 7-day lead creates dated queued delivery | `equipment.json:688`; `machinery.ts:355,425-460`; `machineDelivered` at `machine-capability.ts:93-104` | source-verified + committed-artifact | Executed / Effective | PASS |
| Starting condition 60 persisted | `equipment.json:907-910`; `engine/scenario.ts:346-364` | committed-artifact + source-verified | Settled | PASS |
| Published 800000¢ resale at condition 60 persisted | `equipment.json:910` vs `scenario.ts#STARTING_FLEET_VALUE_FACTOR=0.6` (`:42`), resale `= 800000*60*0.6/100 = 288000` (`scenario.ts:356-361`) | source-verified arithmetic | Effective / Settled | **FAIL (F-01)** — persisted resale is 288000¢; full-condition basis 480000¢. Not a runtime claim. |
| Second purchase cannot mint unpriced header / bypass lead | duplicate-id check `machinery.ts:359-363`; lead recomputed from catalog `:355,425-429`; `used:true` documented immediate-delivery path `:331-341` | source-verified | Effective | PASS (with documented used-market immediacy) |
| Cash debited once | `applyEffects` single post `machinery.ts:463-480`; `buyMachine` `cashAlreadyPosted` `:481-483` | source-verified | Settled | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-01, F-09) · Observable PASS · Settled PARTIAL (F-01) · Repeatable PARTIAL (lead-time basis).

## Findings
F-01 (High), F-09 (Medium). See `findings-and-fixes.md`.
