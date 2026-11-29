# Findings and fixes — `skid_loader_bucket` (current-source re-run, 2026-11-28)

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/materially misleading; Medium = partial mechanic/hidden state/friction; Low = localized schema/doc drift.

All statuses re-derived from current `src/`. Open counts: Critical 0 · High 0 · Medium 2 · Low 1.

## Open findings

### SLB-02 — Medium — Configure-before-bind workflow refused
- **Finding:** `tools/registry/machinery-configure.ts:147-165` fails closed for a single-capability/loader attachment when neither an explicit `operation` nor a live bound order is present, returning `IMPLEMENT_INCOMPATIBLE` with `enablingTool: start_work_order`. `checkMachineConfigure` (`machinery.ts:701`) can validate `operation=construct` without a live order. **source-verified.**
- **Fix (exact symbols):** In `registry/machinery-configure.ts:147-165`, treat an explicit `operation` as sufficient for loader attachments, or publish the required two-step ordering in the tool description.
- **Positive regression:** `configure_machine` with `operation=construct` stamps the attachment with `switchHours=0.5`, `switchKm=4`.
- **Negative regression:** No `operation` and no live order still returns `IMPLEMENT_INCOMPATIBLE`.

### SLB-03 — Medium — Entity economics and repeatability not evidenced
- **Finding:** No published fixed-seed 365-day path buys/uses/resells this attachment and no per-attachment profit figure exists. `README.md:3-5` limits the scripted-year artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a seed-1 entity driver and scored lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` buying the attachment, completing one construct order and reselling; publish entity margin and year-2 hours/condition in `docs/reference/scripted-year-baseline.json`.
- **Positive regression:** Lens reports a positive recomputed entity margin with persistent hours/condition.
- **Negative regression:** Caller-supplied price or condition gain cannot change the reported margin.

### SLB-04 — Low — Fuel attribution and published-rate drift
- **Finding:** `loaderFuelStamp` (`registry/machinery.ts:157`) returns `{}` for loader-kind machines; catalog `fuel_l_per_hour`/`fuel_capacity_l` are null (`equipment.json:449,463`); the effective 5 L/h comes from `machinery-system.ts#FALLBACK_BURN_L_PER_H.loader:106` and is debited against the attachment's own machine (`fuelRateLPerHour:599`). Status publishes `pumpRateLPerHour: null` (`registry/machinery.ts:748`), hiding the fallback. **source-verified.**
- **Fix (exact symbols):** Either resolve the power unit's published 5 L/h tank in `loaderFuelStamp`/`fuelRateLPerHour` and document shared-tank semantics, or publish the effective fallback rate in `get_machinery_status` via a state/catalog-derived field.
- **Positive regression:** Status reports the rate actually debited and fuel draw matches it.
- **Negative regression:** An empty attachment tank blocks work without charging wear or hours.

## Now-fixed / resolved items (verified against current source)
- **SLB-01 (was High) — RESOLVED — attachment-specific construct gate unreachable from public tool:** `input-schema-fallbacks.json` `start_work_order` key set includes `requiredAttachmentId`, `required_attachment_id`, `attachmentKind`, `attachment_kind`; `registry-work-orders.ts:320-332` reads them and `machine-capability.ts:347-386` enforces them. **source-verified — fixed.**
- **SLB-DOC (was Low) — RESOLVED — repair-quote basis documentation drift:** `lat.md/machinery-labor.md:15,61` names both the full-condition basis and the resale-basis charged quote, matching `machinery.ts#dealerRepairQuoteCents` and `#repairValueGainCents`. **source-verified — fixed.**

## Verified present (no finding)
Catalog identity/prices/lead (`equipment.json:439-464`), `EQUIPMENT_OPERATIONS` `construct` (`equipment.ts:28`), used mint 58/2000 h, switch constants (`machinery.ts:634,639`), wear/grounded/cold helpers, construct completion (`infrastructure-assets.ts#applyStructureConstruction:1190`, idempotent on `lastConstructWorkOrderId`), per-machine NAV (`scoring.ts`), lien and ledger guards — all **source-verified**.
