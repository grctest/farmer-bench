# Stage 1 — Identity and registration

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The waste-duty **catalogue** exists and is exposed: `WASTE_DUTY_KINDS` holds exactly 11 published duties, `WASTE_SPILL_BASE_PENALTY_CENTS` is 500, and the waste tools (`get_waste_status`, `get_spill_status`, `collect_waste`, `record_spill`, `contain_spill`) are single, provider-visible registry entries. But `waste duty` is **not** a published storage kind, manure profile or regulation key: `MANURE_STORAGE_KINDS` has only `pit`/`lagoon`/`stockpile`, `MANURE_PROFILE_BANDS` has four species profiles, and no `WASTE_DUTY_REGULATIONS` key is named `waste_duty`. There is no registration tool for a waste duty, no duty capacity and no duty mass record; the runtime obligation state is the optional `extendedSystems.waste` object (`lastCollectionDay`, `lastCollectionYearIndex`, `spills`).

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exactly one registry entry for each waste tool | Pass | `get_waste_status`, `get_spill_status`, `collect_waste`, `record_spill`, `contain_spill` each appear once (`tools/registry/operations.ts:79,204,231,326,402`); `TOOL_BY_NAME` would throw on duplicate (`tools/registry.ts:950-960`) — source-verified |
| Correct phase / domain | Pass | All five are `domain: 'operations'`; status/spill reads are `phase: '*'`; `collect_waste` is `phase: 'M/A/E'` — source-verified |
| Provider-visible, no placeholder | Pass | No `placeholder`/`agentSafe` on these entries; `isAgentAdmitted` true and `providerVisibleTools` includes them (`tools/registry.ts:1000-1013`) — source-verified |
| Exported schema admits every handler argument / alias | Partial | `collect_waste` schema admits `collected` but not the optional `duty`/`dutyKind`; `contain_spill` schema omits `dutyKind`/`duty_kind`; `get_waste_status` advertises `day` while the handler rejects any `day` — **WD-05** (source-verified) |
| 11 duty kinds | Pass | `WASTE_DUTY_KINDS` lists exactly 11 (`engine/waste-system.ts:89-102`) — source-verified |
| 500¢ base spill penalty | Pass | `WASTE_SPILL_BASE_PENALTY_CENTS = 500` (`engine/waste-system.ts:42`) — source-verified |
| `waste duty` is a `MANURE_STORAGE_KINDS` value | Fail | `{ pit, lagoon, stockpile }` only (`engine/manure-storage.ts:87-91`) — source-verified |
| `waste duty` is a `WASTE_DUTY_REGULATIONS` key | Fail | 11 keys, none named `waste_duty` (`engine/waste-system.ts:814-866`) — source-verified |
| `waste duty` is a `MANURE_PROFILE_BANDS` profile | Fail | Four species bands (`engine/manure-application.ts:38-66`) — source-verified |
| `MAX_MANURE_FACILITIES = 12` bounds the record set | Pass (facilities only) | Checked in `registerManureFacility` (`engine/manure-storage.ts:362`) and both invariants; it does **not** bound duties (which are a static catalogue) — source-verified |
| `manage_manure` exposes the duty | Fail | `manage_manure` exposes storage facilities/windrows only; no waste-duty branch (`tools/registry/manure-storage.ts:125-419`) — source-verified |
| `get_mmp_status` exposes the duty | Fail | Only folds `manureStorageAnimalUnits`; no waste-duty state (`engine/manure-management.ts:237-244`; `tools/registry/compliance.ts:788-810`) — source-verified |
| `get_waste_status` exposes the duty | Pass | Derives due day from persisted `lastCollectionDay` + `WASTE_COLLECTION_INTERVAL_DAYS` and publishes `nightSweep` (`tools/registry/operations.ts:79-202`) — source-verified |
| `scout_field` exposes the duty | Fail | `scout_field` surfaces only `manureStorageEnablingTool`; no waste-duty view — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `get_waste_status` (`phase: '*'`, optional `collectionDay` integer 1–365, plus generated common keys incl. `day`); `get_spill_status` (`phase: '*'`, no args); `collect_waste` (`phase: 'M/A/E'`, requires `collected: boolean`, optional `duty`/`dutyKind`); `record_spill` (`phase: '*'`, requires `material`, `quantity>0`, `unit`, optional `fieldId`); `contain_spill` (`phase: '*'`, requires `spillId`, optional `dutyKind`).
- **Registration and availability predicate:** one entry per tool in `operationsToolEntries` (`registry/operations.ts:75-460`), orders 40, 41, 57, 58, 59. No `available`/`prerequisite` predicate, so each is offered whenever its phase allows.
- **Handler:** inline `invoke` closures in `operationsToolEntries` read `state.extendedSystems?.waste`, validate, and return `{state, code, data}`.
- **Engine mutation:** `collect_waste` sets `lastCollectionDay`/`lastCollectionYearIndex` and calls `chargeWasteDuty` (`engine/waste-system.ts:190`); `record_spill` appends a `WasteSpillRecordState` with `reportingThresholdStatus: 'unconfigured'`; `contain_spill` sets `containedAt` and charges a duty kind (default `spill_cleanup`).
- **Scheduler / Night caller:** none for registration; `advanceWasteNightTick` runs each Night from `finance/lending-night.ts:237` (`covenantsNight` ← `finance-system.ts:190`); `advanceWasteInspectionNight` runs from `automation.ts:576` (`runNightAutomations` ← `scheduler/index.ts:2326`).
- **Persisted state and invariants:** `extendedSystems.waste = { lastCollectionDay?, lastCollectionYearIndex?, spills? }` (`state/types.ts:220-225`); `assertWasteState` (`state/invariants-waste.ts:7`) enforces bounds, unique spill ids, positive quantity, known field and clock consistency; registered in the invariant hub (`state/invariants.ts:186`).
- **Observation / alert:** `get_waste_status` returns `due`, `collectionDay`, `collectionDaySource`, `lastCollectionDay`, `lastCollectionYearIndex`, `nightSweep` with `enablingTool: 'collect_waste'`; `get_spill_status` returns `reportStatus` per spill; `COLLECTION_MISSED`/`SPILL_PENALTY`/`NOTICE_FINE`/`WASTE_INSPECTION` notices map to their enabling tools (`engine/observe-alerts.ts:5680-5683`).
- **Ledger / NAV settlement:** `chargeWasteDuty` posts `utilities` debit / `cash` credit; `advanceWasteNightTick` posts `fines` debit / `cash` credit; both recompute `finance.cashCents` from `accountBalanceCents` (`engine/waste-system.ts:190-215, 546-575`).
- **Exact source symbols:** `WASTE_DUTY_KINDS`, `WASTE_DUTY_REGULATIONS`, `WASTE_SPILL_BASE_PENALTY_CENTS`, `wasteDutyCostCents`, `chargeWasteDuty`, `WASTE_COLLECTION_INTERVAL_DAYS`, `MAX_MANURE_FACILITIES`, `MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
