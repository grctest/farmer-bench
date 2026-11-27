# Findings and fixes — `skid_loader_blade`

## BLF-01 — High — attachment-specific construct gate unreachable from the public tool

- **Finding:** `src/farmbench/tools/registry-work-orders.ts:320-332` reads `requiredAttachmentId`/`attachmentKind`, and `src/farmbench/engine/scheduler/machine-capability.ts:347-386` enforces them with `IMPLEMENT_INCOMPATIBLE`. The generated closed schema key list for `start_work_order` in `src/farmbench/tools/input-schema-fallbacks.json` omits both keys; `src/farmbench/tools/registry/scheduler.ts:302-323` defines no hand-written schema; `src/farmbench/runner/tool-validation.ts:54-71` enforces the closed schema. A native caller cannot scope a construct job to the blade; any construct-capable loader can bind.
- **Fix:** add `requiredAttachmentId`, `required_attachment_id`, `attachmentKind`, `attachment_kind` to `tools.start_work_order` in `input-schema-fallbacks.json`; add `schemaWithExtraArgs('start_work_order', 'scheduler', {...})` in `registry/scheduler.ts:302-323`; refresh `api-manifest.json`. Keep `machineCapabilityVerdict` authoritative.
- **Positive regression:** blade-scoped job bound to the blade runs and applies +10 structure condition exactly once.
- **Negative regression:** same job bound to the bucket → `IMPLEMENT_INCOMPATIBLE`, no condition change.

## BLF-02 — Medium — configure-before-bind refused

- **Finding:** `registry/machinery-configure.ts:143-165` refuses loader attachments without `operation` or a live bound order, reversing the natural configure-then-bind workflow.
- **Fix:** accept explicit `operation` for loader attachments at `:147-165`, or publish the required two-step order in the tool description at `:35-36`.
- **Positive regression:** `configure_machine` with `operation='construct'` stamps the blade and charges 0.5 h / 4 km.
- **Negative regression:** no operation and no order → `IMPLEMENT_INCOMPATIBLE` with `start_work_order`.

## BLF-03 — Medium — entity economics/repeatability not evidenced

- **Finding:** no fixed-seed 365-day blade strategy or per-attachment profit figure is published; `README.md:3-5` limits the scripted artifact to reproducibility evidence.
- **Fix:** add a seed-1 driver and lens (`runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`) that buys a blade, completes a construct order and resells, publishing recomputed margin and year-2 continuity.
- **Positive regression:** recomputed entity margin positive and hours/condition persist.
- **Negative regression:** forged price/gain cannot change the margin.

## BLF-04 — Low — fuel attribution/premise drift

- **Finding:** prompt says 5 L/h from the loader's 70 L tank. Actual: `loaderFuelStamp` (`registry/machinery.ts:159-174`) stamps a 70 L tank on the blade; blade catalog `fuel_l_per_hour`/`fuel_capacity_l` are null (`equipment.json:474,489`); rate falls back to `FALLBACK_BURN_L_PER_H['loader'] = 5` (`machinery-system.ts:100-106`) and debits the blade's own machine. Status shows `pumpRateLPerHour: null` (`registry/machinery.ts:833-835`).
- **Fix:** document per-attachment tanks or publish the effective fallback rate in status.
- **Positive regression:** status rate matches the debited rate; **negative:** empty tank blocks work without wear/hours.

## BLF-05 — Low — "grading/snow" has no distinct operation

- **Finding:** `equipment.json:466-491` publishes only `construct` for the blade; no grading/snow operation or settlement exists. The prompt's framing implies a capability the catalog does not expose.
- **Fix:** add a published operation with completion semantics, or correct the prompt/design doc to generic `construct`.
- **Positive regression:** a grading-specific order binds only the blade; **negative:** a bucket-bound grading order is refused.

## Additional low drift (no ID)

`lat.md/machinery-labor.md:15` claims repair quotes use the full-condition basis, while `machinery.ts#dealerRepairQuoteCents` (`:875-885`) uses condition-scaled resale. Fix the doc or unify the basis; regression: quote and NAV uplift reconcile without compounding NAV.

## Verified present (no finding)

Catalog identity/prices/lead (`equipment.json:466-491`), `EQUIPMENT_OPERATIONS` `construct`, used mint 58/2000 h, switch constants, wear/grounded/cold helpers, construct completion, per-machine NAV, lien and ledger guards — exact symbols in `verification.md`.
