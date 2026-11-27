# Findings and fixes — `skid_loader_forks`

## FRK-01 — High — attachment-specific construct gate unreachable from the public tool

- **Finding:** `src/farmbench/tools/registry-work-orders.ts:320-332` reads the attachment selector; `src/farmbench/engine/scheduler/machine-capability.ts:347-386` enforces it with `IMPLEMENT_INCOMPATIBLE`. The closed generated schema key list for `start_work_order` in `src/farmbench/tools/input-schema-fallbacks.json` omits `requiredAttachmentId`/`attachmentKind`, and `src/farmbench/tools/registry/scheduler.ts:302-323` has no hand-written schema; validation happens at `src/farmbench/runner/tool-validation.ts:54-71`. A native call cannot scope a job to the forks.
- **Fix:** add `requiredAttachmentId`, `required_attachment_id`, `attachmentKind`, `attachment_kind` to `tools.start_work_order` in `input-schema-fallbacks.json`; add `schemaWithExtraArgs('start_work_order', 'scheduler', {...})` in `registry/scheduler.ts:302-323`; refresh `api-manifest.json`.
- **Positive regression:** fork-scoped job bound to forks runs and applies +10 condition once.
- **Negative regression:** blade-bound order → `IMPLEMENT_INCOMPATIBLE`, structure unchanged.

## FRK-02 — Medium — configure-before-bind refused

- **Finding:** `registry/machinery-configure.ts:143-165` refuses loader attachments without `operation` or a live bound order.
- **Fix:** accept explicit `operation` for loader attachments at `:147-165` or publish the two-step ordering in the description at `:35-36`.
- **Positive regression:** configure with `operation='construct'` stamps forks and charges 0.5 h / 4 km.
- **Negative regression:** no operation/order → `IMPLEMENT_INCOMPATIBLE` with `start_work_order`.

## FRK-03 — Medium — entity economics/repeatability not evidenced

- **Finding:** no fixed-seed 365-day forks strategy or profit figure; `README.md:3-5` limits scripted baseline to reproducibility evidence.
- **Fix:** seed-1 driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed margin and year-2 continuity.
- **Positive regression:** positive recomputed entity margin, persistent hours; **negative:** forged price/gain cannot change it.

## FRK-04 — Low — fuel attribution/premise drift

- **Finding:** prompt says loader's tank; actual `loaderFuelStamp` (`registry/machinery.ts:159-174`) stamps each loader-family machine with 70 L; forks catalog `fuel_l_per_hour`/`fuel_capacity_l` are null (`equipment.json:504,517`); burn uses `FALLBACK_BURN_L_PER_H['loader'] = 5` (`machinery-system.ts:100-106`) against the forks' own record; status shows `pumpRateLPerHour: null` (`registry/machinery.ts:833-835`).
- **Fix:** document per-attachment tanks or publish the effective rate.
- **Positive regression:** status rate equals debited rate; **negative:** empty tank blocks work with no wear/hours.

## FRK-05 — Low — "fixed-asset materials" has no distinct operation

- **Finding:** `equipment.json:493-518` publishes only `construct`; no material-handling operation exists.
- **Fix:** add the operation with completion semantics or correct the prompt/design doc.
- **Positive regression:** handling-specific order binds only forks; **negative:** blade-bound handling order refused.

## Additional low drift (no ID)

`lat.md/machinery-labor.md:15` says repair quotes use the full-condition basis; `machinery.ts#dealerRepairQuoteCents` (`:875-885`) uses condition-scaled resale. Fix docs or unify basis; regression: quote and NAV uplift reconcile without compounding NAV.

## Verified present (no finding)

Catalog identity/prices/lead, `EQUIPMENT_OPERATIONS` `construct`, used mint 58/2000 h, switch constants, wear/grounded/cold helpers, construct completion, per-machine NAV, lien/ledger guards — exact symbols in `verification.md`.
