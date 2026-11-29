# Findings and fixes — `skid_loader_blade` (current-source re-run, 2026-11-28)

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/materially misleading; Medium = partial mechanic/hidden state/friction; Low = localized schema/doc drift.

All statuses re-derived from current `src/`. Open counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Open findings

### BLF-02 — Medium — Configure-before-bind workflow refused
- **Finding:** `tools/registry/machinery-configure.ts:147-165` fails closed for a single-capability/loader attachment without an explicit `operation` or live bound order, returning `IMPLEMENT_INCOMPATIBLE` + `enablingTool: start_work_order`; `checkMachineConfigure` (`machinery.ts:701`) can validate `operation=construct` without a live order. **source-verified.**
- **Fix (exact symbols):** In `registry/machinery-configure.ts:147-165`, treat explicit `operation` as sufficient for loader attachments, or publish the two-step ordering in the tool description.
- **Positive regression:** `configure_machine` with `operation=construct` stamps `switchHours=0.5`, `switchKm=4`.
- **Negative regression:** No `operation` and no live order still returns `IMPLEMENT_INCOMPATIBLE`.

### BLF-03 — Medium — Entity economics and repeatability not evidenced
- **Finding:** No published fixed-seed 365-day path buys/uses/resells this attachment and no per-attachment profit figure exists. `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a seed-1 entity driver and scored lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts`; publish entity margin and year-2 hours/condition in `docs/reference/scripted-year-baseline.json`.
- **Positive regression:** Lens reports positive recomputed margin with persistent hours/condition.
- **Negative regression:** Caller-supplied price or condition gain cannot change the reported margin.

### BLF-04 — Low — Fuel attribution and published-rate drift
- **Finding:** `loaderFuelStamp` (`registry/machinery.ts:157`) returns `{}` for loader-kind machines; catalog fuel fields are null (`equipment.json:476,490`); effective 5 L/h from `machinery-system.ts#FALLBACK_BURN_L_PER_H.loader:106`, debited against the attachment's machine; status publishes `pumpRateLPerHour: null` (`registry/machinery.ts:748`). **source-verified.**
- **Fix (exact symbols):** Resolve the power unit's published 5 L/h tank in `loaderFuelStamp`/`fuelRateLPerHour` and document shared-tank semantics, or publish the effective fallback rate in `get_machinery_status`.
- **Positive regression:** Status reports the rate actually debited and fuel draw matches it.
- **Negative regression:** An empty attachment tank blocks work without charging wear or hours.

### BLF-05 — Low — Prompt framing implies an operation the catalog does not expose
- **Finding:** `equipment.json:466-491` publishes only `construct`; no grading or snow operation or settlement exists. The prompt's "grading and snow" framing is out of scope for the exposed surface. **source-verified.**
- **Fix (exact symbols):** Add a published operation with completion semantics, or correct the prompt/design doc to generic `construct`.
- **Positive regression:** A grading/snow-specific order binds only this attachment.
- **Negative regression:** A different-attachment-bound order for that operation is refused.

## Now-fixed / resolved items (verified against current source)
- **BLF-01 (was High) — RESOLVED — attachment-specific construct gate unreachable:** `start_work_order` schema includes `requiredAttachmentId`/`required_attachment_id`/`attachmentKind`/`attachment_kind` (`input-schema-fallbacks.json`); `registry-work-orders.ts:320-332` reads them and `machine-capability.ts:347-386` enforces them. **source-verified — fixed.**
- **BLF-DOC (was Low) — RESOLVED — repair-quote basis doc drift:** `lat.md/machinery-labor.md:15,61` names both quote bases. **source-verified — fixed.**

## Verified present (no finding)
Catalog identity/prices/lead (`equipment.json:466-491`), `EQUIPMENT_OPERATIONS construct`, used mint 58/2000 h, switch constants (`machinery.ts:634,639`), wear/grounded/cold helpers, construct completion (`infrastructure-assets.ts:1190`, idempotent), per-machine NAV (`scoring.ts`), lien and ledger guards — all **source-verified**.
