# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional**

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Catalog identity | `tmr_mixer` / "TMR mixer wagon", `kind: specialist`, `tier: T1`, `mount: tractor`, `required_power_hp: 75`, `fuel_l_per_hour: 5`, `capabilities: ["construct"]`, `lead_time_days: 7`, `fuel_capacity_l: null`. | committed-artifact — `catalog/data/equipment.json#tmr_mixer` (line ~918). |
| Parse & uniqueness | `parseEquipmentCatalog` validates `MachineSchema`, rejects duplicate IDs and enforces operation coverage; exactly one `tmr_mixer` row exists. | source-verified — `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS` (`construct` present), `#MachineSchema`. |
| Prices | 3,500,000¢ new / 1,800,000¢ used / 78,000¢ per-month lease. | committed-artifact — `equipment.json#tmr_mixer`. |
| Public tool / schema | `buy_machine`, `lease_machine`, `sell_machine` (domain `machinery`, phase M/A/E). `buy_machine` fallback schema admits `recommendationId` (+ normalized `recommendation_id`). | source-verified — `tools/registry/machinery.ts#machineryToolEntries`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#DEALER_HANDLER_ARG_KEYS`; `registry-types.ts#TOOL_ARG_ALIASES`. |
| Availability / tier gate | `machineTierAllowedFor` returns true for T1 (only T2/T3 gated), so an ordinary agent may acquire the wagon. | source-verified — `engine/equipment-acquisition.ts#machineTierAllowedFor`; used at `machinery.ts` registry lines 853, 1703. |
| Handler → engine mutation | `buyMachine` appends the fleet record and debits cash once (ledger posts equipment/cash with `cashAlreadyPosted: true`). Used units: condition 58, 2,000 h, `fullConditionValueCents = equipment.purchase_price_cents` (3,500,000¢), `resaleValueCents` from `realisticResaleValueCents`. New units condition 100. | source-verified — `engine/equipment-acquisition.ts#buyMachine`; `tools/registry/machinery.ts` lines 1157–1279. |
| Lead-time activation | `availableYearIndex`/`availableDay` computed from `dayOrdinal + leadTimeDays` (7). Leased machines get a 12-month expiry stamp; Night repossession removes them. | source-verified — `engine/machinery.ts#machineAvailableOrdinal`, `#dayOrdinal`; `engine/machinery-system.ts#repossessExpiredLeases`. |
| Lease economics | `leaseMachineCostCents(monthly, 12)`; leased unit stamped `leased: true`, `resaleValueCents: 0`, monthly `lease_payment` schedule — a cash flow, not a free permanent asset. | source-verified — `engine/equipment-acquisition.ts#leaseMachineCostCents`; `machinery.ts` registry lines 1840–1939. |
| Cash / NAV settlement | Ledger `applyEffects` posts equipment debit + cash credit once; `scoreFarmRun` sums `machine.resaleValueCents` (0 for leased). | source-verified — `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` (machinery bucket). |
| Observation | `get_machinery_status` publishes `availableDay`/`availableYearIndex`, condition, `fullConditionValueCents`, fuel fields. | source-verified — `machinery.ts` registry lines 717–718, 814. |
| Invariants | Dispatcher calls `assertStateInvariants` on post-invoke state. | source-verified — `runner/dispatcher.ts#invokeToolCore` line 1620. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Exactly one T1 specialist `construct` row with 3.5M/1.8M/78k and 7-day lead | committed-artifact + source-verified | Pass |
| Used unit arrives at condition 58 / 2,000 h | source-verified | Pass |
| Buy/lease debit cash once and post asset into NAV | source-verified | Pass |
| Lease is a cash flow, not a permanent free asset | source-verified | Pass |
| T1 gating admits an ordinary agent | source-verified | Pass |

## Stage findings

- **TMR-USED-NAV (Medium, Open — source-verified arithmetic).** The used unit is minted with `fullConditionValueCents = 3,500,000` (the *new* price) and `realisticResaleValueCents` applies condition 0.58, hours wear 0.40 (2,000/5,000), age 0.10 (2 yr × 0.05) and the 0.25 haircut: 3,500,000 × 0.58 × 0.50 × 0.75 = **761,250¢**, ~58% below the 1,800,000¢ paid. This is a material NAV hole at acquisition. Fix and regressions in `findings-and-fixes.md`.

## Resolved since prior audit

- **COMMON-06** — `recommendationId` is admitted by `fallbackArgKeysFor('buy_machine')` and `recommendation_id` is normalized to camelCase (`registry-types.ts` line 313). Verified resolved; not re-reported.

Back to [README index](README.md).
