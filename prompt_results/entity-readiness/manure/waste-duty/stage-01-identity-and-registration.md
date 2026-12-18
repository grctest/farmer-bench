# Stage 1 — Identity and registration (`waste duty`)

**Verdict: Partial** — the duty identity, pricing and the 12-facility bound are live; the prompt's premise that `waste duty` is a `MANURE_STORAGE_KINDS` row or `MANURE_PROFILE_BANDS` profile is stale (F-WD-04).

Evidence frame: seed `1`, `standard`, default opening scenario, 365-day horizon (recorded, not executed). All rows **source-verified**.

## Evidence matrix

| Gate | Requirement | Source symbol / line | Class | Result |
|---|---|---|---|---|
| Exposed | exactly one registry entry | `manure.ts:850-923` (`activate_pollution_rider`), `manure-storage.ts:120-372` (`manage_manure`), `operations.ts:74-194` (`get_waste_status`), `compliance.ts:777-791` (`get_mmp_status`); one `name:` literal each on disk | source-verified | Pass |
| Exposed | correct phase/domain | `activate_pollution_rider` domain `operations`, phase `M/A/E`; `manage_manure` domain `field_work`, `M/A/E`; `get_waste_status`/`get_mmp_status` phase `*` | source-verified | Pass |
| Exposed | provider-visible, not placeholder | `tools/registry.ts#providerVisibleTools :968-970`, `#exportToolSchemas :1157-1173`; none of these names in `PLACEHOLDER_TOOL_NAMES :1136` | source-verified | Pass |
| Exposed | schema admits actions/aliases | `input-schema-fallbacks.json`: `activate_pollution_rider` → `action,capCents,riderCapCents,rider_cap_cents`; `manage_manure` hand-written schema `manure-storage.ts:36-48,130-176` | source-verified | Pass (except F-WD-05) |
| Exposed | 11 duty kinds, 500c base penalty | `waste-system.ts#WASTE_DUTY_KINDS :89-101` (11), `#WASTE_DUTY_REGULATIONS :814-866` (11), `#WASTE_SPILL_BASE_PENALTY_CENTS :42 = 500` | source-verified | Pass |
| Exposed | `waste duty` in `MANURE_STORAGE_KINDS` / `MANURE_PROFILE_BANDS` | `manure-storage.ts#MANURE_STORAGE_KINDS :89-93` = `pit/lagoon/stockpile`; `manure-application.ts#MANURE_PROFILE_BANDS :37-66` = 4 species profiles | source-verified | **Fail (F-WD-04)** |
| Reachable | `MAX_MANURE_FACILITIES = 12` bounds records | `manure-storage.ts:111`; enforced at `registerManureFacility :364-366` (`RECORD_CAP_EXCEEDED`) and both invariants | source-verified | Pass |
| Reachable | state exposes it | `get_waste_status` (`operations.ts:92-192`) reads `extendedSystems.waste`; `get_mmp_status` (`compliance.ts:783+`) reads catalog + plan; `manage_manure action=status` reads `manureStorage` (`manure-storage.ts:210-259`) | source-verified | Pass |
| Effective | priced state, not a strategy | `wasteDutyCostCents` `:176-182` from `DUTY_COST_CENTS :107-119`; `chargeWasteDuty :190-215` posts `utilities`/`cash`; `pollutionRiderPremiumCents :916-921` | source-verified | Pass |
| Durable | invariant validates identity | `state/manure-invariants.ts#assertManureApplicationRecords :27-125`, `#assertManureManagementPlanState :128-320`; `state/invariants-waste.ts#assertWasteState :7-55`; `invariants-extra.ts:2767-2776` validates `pollutionRider` | source-verified | Pass |

## Complete trace

- **Public tools / actions and schemas:** `activate_pollution_rider` (`operations`, `M/A/E`, args `capCents`/`riderCapCents`); `manage_manure` (`field_work`, `M/A/E`, hand-written closed schema with `action|verb` alternatives and per-action required clauses); `get_waste_status`, `get_mmp_status` (`*`). No separate `waste_duty` tool is registered — duty identity lives in engine tables.
- **Registration and availability predicate:** `TOOL_REGISTRY` spreads `manureToolEntries` and `manureStorageToolEntries` (`tools/registry.ts:165-166`); `availableToolsForState :1054-1088` applies phase, `available`, `prerequisite`, external-labor and livestock gates. None of these five tools carries a hidden `available`/`prerequisite` predicate, so a correct agent can see them in `M/A/E` (`*`) without hidden state.
- **Handler → engine mutation:** `activate_pollution_rider` validates a positive safe-integer cap, refuses a second purchase (`ALREADY_ACTIVE`), debits `premiumCents = 0.1 × capCents` via `postLedgerEntry` and calls `activatePollutionRider` (`waste-system.ts:946-960`) to persist `{active: true, capCents}` on `extendedSystems.pollutionRider`. `manage_manure action=register` calls `registerManureFacility` (`manure-storage.ts:343-391`), which pays the published registration cost and appends a `ManureFacilityRecord` with `levelKg: 0`.
- **Scheduler / Night caller:** duty charges are reached from `advanceWasteNightTick` (`waste-system.ts`, Night via `finance/lending-night.ts:168`) and `runNightAutomations` (`automation.ts:558`); the rider is consumed by both the spill-accrual and inspection blocks (`:555`, `:709`).
- **Persisted state and invariants:** `extendedSystems.waste`, `.pollutionRider`, `.manureStorage.facilities`, `programsState.applications/funds`; validated by `assertWasteState`, `assertManureStorageState` and `invariants-extra.ts:2767`.
- **Observation / alert:** `buildObservation` publishes `manureReadiness.pollutionRider` (`observe.ts:3874-3881`) and `storageKinds` (`:3882-3886`); `manureAlerts` (`manure-storage.ts:1169+`) names `manage_manure`; no public read enumerates the 11 duty kinds or their regulations.
- **Ledger / NAV settlement:** premium posts `insurance`/`cash`; duty posts `utilities`/`cash`; `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:46`) prices registered facilities inside `structures` and `complianceLiabilityNavValueCents` (`:64`) carries the MMP fee in `obligations`.

## Gap

F-WD-04: the identity premise is wrong as written. The entity is implemented as a `WasteDutyKind` priced by `WASTE_DUTY_REGULATIONS`, with `MAX_MANURE_FACILITIES = 12` bounding a separate facility record set. No source change is proposed to invent a `waste_duty` storage kind.

## Regression scenarios

- Positive: query `WASTE_DUTY_KINDS`/`WASTE_DUTY_REGULATIONS` → 11 entries; `WASTE_SPILL_BASE_PENALTY_CENTS` → 500; registering a 13th facility returns `RECORD_CAP_EXCEEDED`.
- Negative: `manage_manure action=register kind='waste_duty'` returns `VALIDATION_ERROR` and leaves state unchanged.
