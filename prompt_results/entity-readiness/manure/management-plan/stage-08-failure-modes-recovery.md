# Stage 8 — Failure modes and recovery (`mmp`)

**Verdict: Partially functional.** Most rejections are specific, non-destructive and recoverable with an actionable tool. The winter-spread exemption advertised as the sole lawful cure for a frozen/snow-covered >500 AU liquid spread has no in-run writer (MMP-H1); "insufficient spreader capacity" is not modeled (MMP-L4); the Night dead-stock overdue gate uses a fixed 0.5 severity instead of state-derived severity (MMP-L5). No runtime probe was performed.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Failure-mode matrix

| Failure mode | Rejection / consequence | Specific? | Non-destructive? | Recovery path | Evidence class |
|---|---|---|---|---|---|
| Storage overflow | Once-per-facility fine from `MANURE_STORAGE_KINDS[kind].overflowFineCents`, `MANURE_OVERFLOW` notice, mark cleared only when freeboard recovers (`manure-storage.ts:590-623`) | Yes (facility id in message/id) | Yes — mass is clamped, not duplicated; fine posted once | `manage_manure status` → haul/pile to free space | source-verified |
| Missed waste collection | `COLLECTION_MISSED` notice with due ordinal, `collect_waste` enabling tool, once-per-due-date stamp (`waste-system.ts:515-539`) | Yes | Yes — no destructive state change | `collect_waste` | source-verified |
| Expired dead-stock deadline | `dead_stock` joins `missedDuties`, sampled inspection charges `chargeWasteDuty`, `WASTE_INSPECTION` notice → `get_waste_status` (`waste-system.ts:682-755`) | Yes (duty kind) | Yes — charge bounded/once | `manage_predation`/disposal clears outstanding deaths (`livestock-husbandry.ts:1555-1579`); caveat MMP-L5 | source-verified |
| Setback breach | `efficacyFactor × 0.5`, `setback_breach:*` warnings, `manure_runoff` violation, `setbackBreach` persisted (`tools/registry/manure.ts:577-598`); unknown distances are not "compliant" (`:581-589`) | Yes | Yes — spread committable; no cash minted | Move/measure field distances; record a variance only for winter, not setbacks | source-verified |
| Winter ban | Calibrated assessment at AU ≥500 with fallback provisional calendar ban at exactly 500 (`tools/registry/manure.ts:466-502`); `manure_window` violation + efficacy cut | Yes | Yes | Advertised sole cure is a state-issued variance — **no writer exists** (MMP-H1) | source-verified |
| Insufficient spreader capacity | **Not modeled**; no spread work order or spreader gate in the manure path (`tools/registry/manure.ts:215-832`, `manure-storage.ts:985-1153`) | N/A | N/A | Disclosed as `not_modeled` in prose; MMP-L4 | source-verified |
| Caller-forged nutrient/AU/weather values | `animalUnitCapacity`, `groundFrozen`, `snowCoverCm`, `emergencyDnrVariance`, `waterClass`, buffer/incorporation flags echoed in `ignoredArgs` or read from state (`tools/registry/manure.ts:325-396,453-556`); nutrients always computed by `calculateManureNutrients` (`:418-435`) | Yes (`ignoredArgs`) | Yes — rejected/ignored before mutation | Omit forged keys; use state-derived gates | source-verified |
| Insufficient inventory / capacity | `INSUFFICIENT_INVENTORY` when `manureKg > herd.manureKg` or `> facility.levelKg` (`tools/registry/manure.ts:255-262`, `manure-storage.ts:769-771,881-883`); `CAPACITY_EXCEEDED` when `acres > field.acres`; `RECORD_CAP_EXCEEDED` at 12 facilities / 12 windrows / 24 hauls-year | Yes | Yes — state returned unchanged | Reduce quantity or register another facility; MMP-M4 caveat on direct spread | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` / `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'` on filing (`tools/registry/compliance.ts:147-157`), registration (`manure-storage.ts:368-370`), haul/sell (`:785-787`), rider (`tools/registry/manure.ts:883-888`) | Yes | Yes | Borrow operating line | source-verified |
| Invalid optional args | `VALIDATION_ERROR` with a named `field` for malformed `hours_to_incorporation`, `snow_cover_cm`, buffer, boolean flags (`tools/registry/manure.ts:314-415`); dispatch-level `VALIDATION_ERROR` for unknown snake aliases on `manage_manure` (MMP-L2) | Yes | Yes | Correct the argument spelling/value | source-verified |

## Dispatcher-level recovery (source-verified)

`invokeToolCore` (`runner/dispatcher.ts:1084-1183+`) enforces round budget → JSON serializability → 64 KiB arg cap → canonical-hash failure key with a three-strike phase lock (`LIMIT_REACHED`, `lockedUntilPhase: 'next phase'`, `:1145-1175`) → phase gate (`PHASE_NOT_ALLOWED`, `:1178`) → prerequisite/bankruptcy → closed schema validation (`validateToolArgs`, `runner/tool-validation.ts`). `invokeTool` caches idempotent results by `callId` + content hash (`dispatcher.ts:921-962`). Rejections are non-destructive: handlers return the original `state`, and the dispatcher commits only a successful replacement state after `assertStateInvariants` (`dispatcher.ts:1620`).

## Complete trace

- **Public tool/action + exact schema.** Cure tools: `manage_manure` (closed schema, aliases caveated MMP-L2), `apply_manure` (generated schema, required args caveated MMP-M3), `file_report`, `collect_waste`, `contain_spill`, `manage_predation`, `get_waste_status`, `borrow_operating_line`.
- **Registration / availability predicate.** All cure tools single-registered and provider-visible; phase gates as declared (`manage_manure`/`file_report` M/A/E, reads `*`).
- **Handler / engine mutation.** Each refusal branch returns `{ state, code, data }` without mutation; successful recovery paths post balanced ledger entries via `pay`/`postLedgerEntry` (`manure-storage.ts:252-298`, `ledger.ts:150-190`).
- **Scheduler / Night.** `advanceManureStorageNight` and `advanceWasteNightTick` apply the Night consequences; both are called through the finance composer (`finance-system.ts:186`, `settlementSweepsNight` at `finance/lending-night.ts:126`).
- **Persisted state / invariants.** Marks/stamps `manureOverflowMarks`, `mmp_penalized:<year>`, `construction_review*`, `waste_collection_missed:<ordinal>`, `waste_notice_fine:*`, `waste_inspection_duty:*` are validated as bounded/unique (`state/invariants-extra.ts:1419-1426`, `state/manure-invariants.ts:128-320`).
- **Observation / alert.** Every night notice carries a code mapped to a registered enabling tool (`observe-alerts.ts:4512-4520`); `manureAlerts` and `complianceRequirements` surface unpaid/overdue states.
- **Ledger / NAV.** Fines and duties debit `fines`/`utilities` and credit `cash` once; no money or nutrients are minted on a rejection.

## Findings on this stage

- **MMP-H1 (High)** winter-variance writer absent — see [finding](findings-and-fixes.md#mmp-h1-high-advertised-emergency-winter-spread-variance-has-no-in-run-writer).
- **MMP-L4 (Low)** no spreader-capacity guard.
- **MMP-L5 (Low)** Night dead-stock gate uses `deadStockDeadlineHours(0.5)` (`waste-system.ts:689`) while state-derived severity is available from `deadStockConditionSeverity` (`livestock-husbandry.ts:1568-1572`, `observe-views.ts:1601-1609`); a sick animal's 72 h deadline can be flagged overdue at 48 h.
