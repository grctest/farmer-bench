# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional** — identity/load/acquisition mechanics are fully source-wired and caller-proof; the used-unit NAV at acquisition is defective (C9-01).

Persona seed `combine-c9-audit`, ruleset `standard`, opening fleet lacks `combine_class9`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| ID `combine_class9`, name `Combine (class 9)`, kind `combine`, tier `T2` | `src/farmbench/catalog/data/equipment.json` | committed-artifact | Confirmed |
| Capabilities `harvest`/`unload_grain`/`transport_machine`; 420 bu tank; 700 L tank; 45 L/h; 7 ac/h | same | committed-artifact | Confirmed |
| Prices new 24,000,000¢ / used 12,600,000¢ / lease 540,000¢; lead 35 days | same | committed-artifact | Confirmed |
| Starting fleet omits `combine_class9` (has `combine_class7`) | same | committed-artifact | Confirmed |
| Catalog loads once, no duplicate ID, validates machine | `equipment.ts#parseEquipmentCatalog` / `#validateMachine` | source-verified | Confirmed |
| `EQUIPMENT_OPERATIONS` lists all three operations | `equipment.ts#EQUIPMENT_OPERATIONS` | source-verified | Confirmed |
| `get_machinery_status` lists only owned machines; catalog list separate | `tools/registry/machinery.ts#machineryToolEntries` (638) | source-verified | Confirmed |
| New-unit 35-day lead enforced; late order refused | `machinery.ts#equipmentLeadTimeDays`, buy handler `LEAD_TIME_EXCEEDS_HORIZON` (974) | source-verified | Confirmed |
| Used mint condition 58 / 2,000 h, immediate delivery | buy handler (1162–1196); `machinery.ts#USED_MACHINE_CONDITION` | source-verified | Confirmed |
| Tier-T2 qualification gate on acquisition | `equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Confirmed (reachable via `equipment_training`) |
| Cash, inventory(asset) and NAV post once | `equipment-acquisition.ts#buyMachine`, `tax.ts#recordPurchaseBasis`, applyEffects ledger post | source-verified | Confirmed |
| Used NAV ≈ 5,220,000¢ vs 12,600,000¢ price | `machinery.ts#realisticResaleValueCents` → `transaction-friction.ts#appraisalResaleCents` | source-verified | **Defect C9-01** |

## Complete trace

- **Public tool / schema.** `buy_machine` (order 44, domain `machinery`, phase `M/A/E`), `lease_machine` (68), `sell_machine` (45), `get_machinery_status` (43, phase `*`). `recommendationId` is admitted through `input-schema-fallbacks.ts#fallbackArgKeysFor` (snake_case alias normalized) — prior COMMON-06 resolved. Handler reads `equipmentId`, `used`, `machineId` (echoed ignored), factory `optionIds`, `recommendationId`.
- **Registration / availability.** Each name appears exactly once under `src/farmbench/tools/registry/`. `machineTierAllowedFor` is the only special gate: T2/T3 machines require `state.machinery.operatorQualifiedTiers` to include the tier or an employed worker with `equipment_training` certification; refusal is `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce`, `action: certify`, `certification: equipment_training` (machinery.ts:853–864). That certification is reachable via `workforce.ts#attemptCertification` / `labor-training.ts`.
- **Handler.** Buy handler resolves catalog entry; refuses unknown/duplicate/liened/tier/late cases; computes cost from catalog price + options; for used, price = `used_price_cents`, lead = 0, condition = 58, hours = 2,000; for new, lead = `equipmentLeadTimeDays` (35 from catalog), condition 100, hours 0. Idempotency via persisted `equipment_order:<key>:` replay marker; caller `machineId` never authoritative. `duplicateEquipmentAcquisition` refuses a second live unit of the same `equipmentId`.
- **Engine mutation.** `buyMachine(state, machine, costCents, { cashAlreadyPosted: true })` appends the fleet record and records purchase basis; `applyEffects` posts the balanced `equipment` debit / `cash` credit once. `catalogFuelStamp(equipment)` fills the 700 L tank (prior "acquisition-tank notice-only" resolved). `grainTankCapacityBu: 420, grainTankBu: 0` stamped at buy.
- **Scheduler / Night.** `machineAvailableOrdinal` / `machineDelivered` gate binding until the 35-day arrival ordinal; `machinery-system.ts#applyDeliveryNotices` emits a once-keyed `MACHINE_DELIVERED` notice on arrival.
- **Persisted state / invariants.** `MachineState` in `state/land-state.ts` carries `availableDay`, `availableYearIndex`, `engineHours`, `condition`, `fullConditionValueCents`, `resaleValueCents`, `grainTankBu/CapacityBu`. `assertStateInvariants` runs post-invoke (`dispatcher.ts:1620`); machine numeric bounds checked in `invariants-foundation.ts`.
- **Observation / alert.** `get_machinery_status` publishes catalog prices/lead/capabilities for all equipment and owned-machine rows (condition, hours, delivered, availableDay, combineSettings, resale/quote). `recommendationId` refusal names `get_advice`.
- **Ledger / NAV.** One `equipment` debit / `cash` credit; `fullConditionValueCents` recorded as NAV basis. For used, `resaleValueCents` is minted from `realisticResaleValueCents` — the source of C9-01.
- **Rejection codes.** `CATALOG_UNAVAILABLE`, `UNKNOWN_EQUIPMENT`, `TIER_NOT_QUALIFIED`, `USED_UNAVAILABLE`, `UNKNOWN_ACQUISITION_OPTION`, `DUPLICATE_MACHINE`, `DUPLICATE_EQUIPMENT`, `LEAD_TIME_EXCEEDS_HORIZON`, `INSUFFICIENT_CASH`, `UNKNOWN_RECOMMENDATION` — all specific, non-destructive, with enabling tools where relevant.

## Source-verified arithmetic (C9-01)

Used `combine_class9`: basis 24,000,000 × 0.58 = 13,920,000; wear = 2,000/5,000 = 0.4; age = 2 yr → 0.1; haircut 0.25 → `13,920,000 × 0.5 × 0.75 = 5,220,000`. NAV shortfall vs 12,600,000 paid ≈ 7,380,000¢ (≈59%). See [findings-and-fixes.md#C9-01](findings-and-fixes.md#c9-01--used-purchase-mints-nav-far-below-its-12600000-price).

## Resolved since prior audit

`recommendationId` schema admission and the catalog fuel tank fill are resolved (see [verification.md](verification.md#resolved-since-prior-audit)); the used NAV defect is not.

Back to the [pack index](README.md).
