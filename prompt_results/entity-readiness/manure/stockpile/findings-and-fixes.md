# Findings and fixes — manure stockpile

Evidence frame: seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). Every finding is **source-verified** from current `src/`; no runtime probe was performed. Severity: Critical 0 · High 0 · Medium 2 · Low 5.

## M-01 (Medium) — Stored stockpile mass cannot be spread directly once the herd pool is empty

- **Where:** `src/farmbench/tools/registry/manure.ts#applyManure` `:255-262` checks `manureKg > herd.manureKg + 1e-9 → INSUFFICIENT_INVENTORY` **before** `drawManureFromStorage` at `:719`. The storage authority is intentionally independent of the herd pool (`src/farmbench/engine/manure-storage.ts#haulManure:767-770` comment), so a full stockpile can coexist with an empty `herd.manureKg`.
- **Why it matters:** the single `stockpile` entity is supposed to return its nutrients to land. After the producing herd is sold or drawn down, thousands of kilograms remain in `facility.levelKg` but every direct `apply_manure` call fails; only the much slower compost chain (`pile → turn×3 → cure 60 d → apply`) can consume that mass. Technical support is partial; no money or nutrients are minted.
- **Exact fix:** in `src/farmbench/tools/registry/manure.ts#applyManure`, accept an optional `source`/`facilityId` argument (add both spellings to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME['apply_manure']` and regenerate `input-schema-fallbacks.json`); when `source === 'storage'`, resolve available mass from `manureStorageFor(state).facilities` (`levelKg`, filtered by `facilityId`) instead of `herd.manureKg`, and call `drawManureFromStorage(state, manureKg, 'applied', facilityId)` without `removeManureFromPool`. Keep the existing herd-pool path unchanged for herd-targeted spreads, and echo the chosen `source` in `data`.
- **Positive regression:** register stockpile with capacity 10,000 kg; fill it at Night; zero the herd pool (sell herd); call `apply_manure` with `source: 'storage', facilityId, manureKg: 500, fieldId, applicationMethod: 'immediate_incorporation'`. Expect `OK`, field soil N/P/K increased, facility level down 500 kg, one `DrawnApplicationRecord` stamped `storageDrawn: true`.
- **Negative regression:** request `manureKg > facility.levelKg` with an empty herd pool. Expect `INSUFFICIENT_INVENTORY`, unchanged `facility.levelKg`, unchanged field soil and no ledger entry.

## M-02 (Medium) — Published `manure_storage` waste duty is sampled but never charged

- **Where:** `src/farmbench/engine/waste-system.ts#DUTY_COST_CENTS.manure_storage = 8000` (`:115`), `WASTE_DUTY_KINDS` (`:97`), `WASTE_DUTY_REGULATIONS.manure_storage` (`:850-853`, "required freeboard held before spring; no topping over"). `advanceWasteNightTick` only ever pushes `spill_cleanup` and `dead_stock` into `missedDuties` (`:683-708`); `chargeWasteDuty` callers are `tools/registry/operations.ts:259` (`container_return`), `:410` (`spill_cleanup`), `waste-system.ts:724` (sampled inspection) and `:1049` (`chemical_disposal`) — none charges `manure_storage`.
- **Why it matters:** a documented compliance duty with a published price and regulation is advertised to inspectors and agents but has no settlement consequence. The physical freeboard consequence is live through `manureAlerts` and the 8,000¢ overflow fine (`manure-storage.ts:590-617`), so this is not money minting, but it is a materially misleading compliance gap.
- **Exact fix:** in `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, add a freeboard condition to `missedDuties` — `if (any storage facility breaches requiredFreeboard) missedDuties.push('manure_storage')`. Avoid the existing import cycle (`manure-storage.ts` imports `manureStorageSafe` from `waste-system.ts`): pass a boolean `freeboardBreached` into `advanceWasteNightTick` from `src/farmbench/engine/finance/lending-night.ts:168`, where both modules are already available, or move `manureStorageSafe` to a neutral helper. Let the existing sampled-duty loop charge the duty once per day via `wasteChargeOnceKey`, and reconcile with the overflow fine so a single overflow event is not fined twice (e.g. skip the duty when a `MANURE_OVERFLOW` mark was stamped that day).
- **Positive regression:** a stockpile above its freeboard threshold at Night → exactly one `WASTE_INSPECTION` notice naming `manure_storage` and one 8,000¢ `utilities`/`cash` posting if the duty is sampled.
- **Negative regression:** the same Night replayed with the same application stamps → no second duty charge; a facility with adequate freeboard → `manure_storage` absent from `missedDuties`.

## L-01 (Low) — Mass-conservation invariant hardcodes the collection caps (M-05)

- **Where:** `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation:358-363` uses literals `12`, `12`, `24`; `src/farmbench/engine/manure-storage.ts:111-113` exports `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS`. (`invariants-extra.ts#assertManureStorageState:1398-1401` already uses the constants.)
- **Why it matters:** caps agree today, so no current false rejection, but a future cap change would silently desynchronise the two invariant paths.
- **Exact fix:** import the three constants from `../manure-storage.ts` in `manure-invariants.ts` and replace the literals in the cap check.
- **Positive regression:** a state at exactly 12 facilities / 12 windrows / 24 hauls in the current year validates.
- **Negative regression:** one more than any exported cap is rejected with `TypeError('manure storage collections exceed their caps')`.

## L-02 (Low) — `apply_manure` exported schema declares no required arguments

- **Where:** `src/farmbench/tools/registry/manure.ts#manureToolEntries` order 19 has only a `description` (no `inputSchema`), so `src/farmbench/tools/registry.ts#fallbackInputSchema` builds it; `REQUIRED_TOOL_ARGS` (`registry.ts:491-608`) has no `apply_manure` entry, while the description (`:846`) says `herd_id`, `field_id`, `manure_kg`, `application_method` are required. An empty call passes boundary validation and fails in the handler with `UNKNOWN_FIELD` (`:224-226`).
- **Why it matters:** a schema-driven agent cannot tell which arguments are mandatory from the exported schema; the rejection code is a domain `UNKNOWN_FIELD` rather than a named-path `VALIDATION_ERROR`.
- **Exact fix:** add to `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`: `apply_manure: [['herdId','herd_id'], ['fieldId','field_id'], ['manureKg','manure_kg'], ['applicationMethod','application_method']]`; the generated schema and `validateToolArgs` pick this up automatically.
- **Positive regression:** a call with all four canonical or snake_case keys reaches the handler and settles a manure application.
- **Negative regression:** an empty call is refused at the dispatcher with `VALIDATION_ERROR` and a named required path, with no state change.

## L-03 (Low) — `manage_manure action=register` drops the computed cost from its result

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:198-203` returns `{ state, code: 'OK', data: { facilityId } }`, discarding `registerManureFacility`'s `data.costCents` (`src/farmbench/engine/manure-storage.ts:389`).
- **Why it matters:** the stockpile is priced state (0.4¢/kg); cash and NAV reflect the charge, but the agent cannot corroborate the price from the tool result and must infer it.
- **Exact fix:** return `data: { facilityId, costCents: result.data.costCents }` from the `register` case (and keep the failure branch unchanged).
- **Positive regression:** registering a stockpile of capacity 10,000 kg returns `costCents: 4000` and cash falls by 4,000¢.
- **Negative regression:** `capacityKg: 0` or insufficient cash → `VALIDATION_ERROR`/`INSUFFICIENT_FUNDS`, no facility record and no cost reported.

## L-04 (Low) — Identity is split across three tables, not one `stockpile` row (M-06)

- **Where:** `MANURE_STORAGE_KINDS.stockpile` (`manure-storage.ts:89-93`), `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile` (`:318-324`), `WASTE_DUTY_REGULATIONS.manure_storage` (`waste-system.ts:814-866`) and `DUTY_COST_CENTS.manure_storage` (`:115`); `MANURE_PROFILE_BANDS` (`manure-application.ts:37-66`) has only species nutrient profiles, no `stockpile` key.
- **Why it matters:** the audit prompt phrases these as one `stockpile` row; a consumer querying a single `stockpile` id across tables finds only two of three. This is a documented product/design decision, not a runtime defect, and the cheapest-band fact is source-verified.
- **Exact fix:** add a documented crosswalk module (or an alias key in `WASTE_DUTY_REGULATIONS` mapping `stockpile → manure_storage`) and record the identity split in `lat.md/environmental-systems.md` — proposed only; no docs were modified in this audit.
- **Positive regression:** a consumer resolving `stockpile` gets the storage kind, capacity price, waste duty and feedstock-species nutrient profile through one lookup.
- **Negative regression:** an unknown kind/duty continues to return `VALIDATION_ERROR`/`unknown_manure_facility` rather than a silent default.

## L-05 (Low) — Insufficient-spreader-capacity rejection is not modeled

- **Where:** `src/farmbench/tools/registry/manure.ts#manureToolEntries` `apply_manure` description `:846` ("application labor, machinery, and cost are not modeled"); no spreader/implement gate in `apply_manure` (`:215-832`) or `manure-storage.ts#applyFinishedCompost` (`:985-1153`); `grep spreader` in both files returns no match.
- **Why it matters:** stage 8 enumerates insufficient spreader capacity as a required failure mode; today a spread succeeds regardless of spreader availability. The absence is honestly disclosed in the tool description, so this is localized drift rather than hidden state or money minting.
- **Exact fix:** add an optional `spreaderId` argument to `apply_manure`'s generated schema and gate it through the existing machinery capability/capacity authority used by lime/spread work orders (`src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders` pattern), returning `PRECONDITION_FAILED` with `enablingTool: 'configure_machine'` or `'hire_contractor'` when no capable spreader is free. If the product decision remains "not modeled", keep the explicit disclosure and remove the failure mode from the stage-8 expectation.
- **Positive regression:** with a free, capable spreader, `apply_manure` settles and records the machine use once.
- **Negative regression:** no capable spreader → `PRECONDITION_FAILED` with an actionable enabling tool, field soil and storage level unchanged.

## Resolved since prior audit (historical → source-verified)

- **Prior F-02 — "no field-scout read of facility fill or days-to-full" — RESOLVED.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` `scout_field` result `:973-985` now publishes `manureStorage: [{ facilityId, fillFraction, daysToFull }]` plus `manureStorageEnablingTool: 'manage_manure'`; `src/farmbench/engine/observe.ts#manureReadinessObservation:3847-3914` publishes the full stockpile readiness view. Both derive from persisted state and carry validated enabling tools.
- **Prior F-01 — hardcoded cap literals — NOT RESOLVED**, re-reported as L-01 above.
- Prompt post-remediation notes re-derived as current, not re-reported as open: Night path live (`finance-system.ts:186`); guardrail helpers live (`manureStorageSafe` at `manure.ts:617-633` and `manure-storage.ts:1199-1213`; `manureReconciliation` at `:568` and `manure-storage.ts registry :221`); single generation authority with labelled estimators (`:568`, `:219-222`); facility condition decays (`finance/structure-wear-night.ts:33-46`); MMP filing invariant relaxed (`state/manure-invariants.ts:308-319`); construction-review notice maps to `file_report` (`observe-alerts.ts:4514-4515`); setbacks/winter gates live (`manure.ts:499-611`, `manure-storage.ts:1052-1097`); cheapest stockpile band present (`manure-storage.ts:89-93, :318-324`). No runtime probe is claimed.
