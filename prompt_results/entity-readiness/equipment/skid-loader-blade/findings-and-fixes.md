# Findings and fixes — `skid_loader_blade`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### BLF-02 — Medium — Configure-before-bind workflow refused

- **Finding:** `tools/registry/machinery-configure.ts:147-165` fails closed for a single-capability/loader attachment when neither `operation` nor a live bound order is present, returning `IMPLEMENT_INCOMPATIBLE` with `enablingTool: start_work_order`. `checkMachineConfigure` itself can validate `operation=construct` without a live order. **source-verified.**
- **Fix (exact symbols):** In `registry/machinery-configure.ts:147-165`, treat an explicit `operation` as sufficient for loader attachments, or publish the required two-step ordering in the tool description.
- **Positive regression:** `configure_machine` with `operation=construct` stamps the attachment with `switchHours=0.5`, `switchKm=4`.
- **Negative regression:** No `operation` and no live order still returns `IMPLEMENT_INCOMPATIBLE`.
### BLF-03 — Medium — Entity economics and repeatability not evidenced

- **Finding:** No published fixed-seed 365-day path buys/uses/resells this attachment and no per-attachment profit figure exists. `README.md:3-5` limits the scripted-year artifact to reproducibility evidence. A source-only audit cannot establish economic viability. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a seed-1 entity driver and scored lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` buying the attachment, completing one construct order and reselling; publish entity margin and year-2 hours/condition in `docs/reference/scripted-year-baseline.json`.
- **Positive regression:** Lens reports a positive recomputed entity margin with persistent hours/condition.
- **Negative regression:** Caller-supplied price or condition gain cannot change the reported margin.
### BLF-04 — Low — Fuel attribution and published-rate drift

- **Finding:** The prompt premise (5 L/h from a shared 70 L loader tank) is stale. `loaderFuelStamp` (`registry/machinery.ts:159-174`) stamps a 70 L default on every loader-family machine; the catalog `fuel_l_per_hour`/`fuel_capacity_l` are null; the effective 5 L/h comes from `machinery-system.ts#FALLBACK_BURN_L_PER_H.loader` and is debited against the attachment's own machine. Status publishes `pumpRateLPerHour: null`, hiding the fallback. **source-verified.**
- **Fix (exact symbols):** Either resolve the power unit's published 5 L/h tank in `loaderFuelStamp`/`fuelRateLPerHour` and document shared-tank semantics, or publish the effective fallback rate in `get_machinery_status` via a state/catalog-derived field.
- **Positive regression:** Status reports the rate actually debited and fuel draw matches it.
- **Negative regression:** An empty attachment tank blocks work without charging wear or hours.
### BLF-05 — Low — Prompt framing implies an operation the catalog does not expose

- **Finding:** `equipment.json:466-491` publishes only `construct`; no grading or snow operation or settlement exists (BLF-05, Low). **source-verified.**
- **Fix (exact symbols):** Add a published operation with completion semantics, or correct the prompt/design doc to generic `construct`.
- **Positive regression:** A operation-specific order binds only this attachment.
- **Negative regression:** A different-attachment-bound order for that operation is refused.

## Now-fixed / resolved items (verified against current source)
- **BLF-01 (was High) — RESOLVED — attachment-specific construct gate unreachable from public tool:** Stale report claimed `start_work_order` schema omitted the attachment selector. Current `input-schema-fallbacks.json` `start_work_order` key set includes `requiredAttachmentId`, `required_attachment_id`, `attachmentKind` and `attachment_kind`; `registry-work-orders.ts:320-332` reads them and `machine-capability.ts:347-386` enforces them. **source-verified — fixed.**
- **BLF-DOC (was Low) — RESOLVED — repair-quote basis documentation drift:** Stale report claimed `lat.md/machinery-labor.md:15` named only the full-condition basis. Current doc explicitly names both the full-condition basis and the resale-basis charged quote (`lat.md/machinery-labor.md:15,61`), matching `machinery.ts#dealerRepairQuoteCents` and `#repairValueGainCents`. **source-verified — fixed.**

## Verified present (no finding)

Catalog identity/prices/lead (`equipment.json:466-491`), `EQUIPMENT_OPERATIONS` `construct` (`equipment.ts:28`), used mint 58/2000 h, switch constants (`machinery.ts:634,639`), wear/grounded/cold helpers, construct completion (`infrastructure-assets.ts#applyStructureConstruction`), per-machine NAV (`scoring.ts:549-550`), lien and ledger guards — all **source-verified**.
