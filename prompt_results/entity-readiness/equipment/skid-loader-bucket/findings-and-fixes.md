# Findings and fixes — `skid_loader_bucket`

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

## SLB-01 — High — attachment-specific construct gate unreachable from the public tool surface

- **Finding:** `start_work_order` reads `requiredAttachmentId`/`required_attachment_id` and `attachmentKind`/`attachment_kind` in `src/farmbench/tools/registry-work-orders.ts:320-332`, and `src/farmbench/engine/scheduler/machine-capability.ts:347-386` refuses a mismatched implement with `IMPLEMENT_INCOMPATIBLE`. But the generated closed schema key list for `start_work_order` in `src/farmbench/tools/input-schema-fallbacks.json` contains neither key; `src/farmbench/tools/registry/scheduler.ts:302-323` has no hand-written `inputSchema`; `src/farmbench/runner/tool-validation.ts:54-71` enforces the closed schema. A native provider call sending either key is therefore rejected at the boundary, and a bucket-scoped job cannot be expressed — any construct-capable loader can be bound.
- **Fix (exact symbols):** add `requiredAttachmentId`, `required_attachment_id`, `attachmentKind`, `attachment_kind` to the `tools.start_work_order` key set in `src/farmbench/tools/input-schema-fallbacks.json`, and add a hand-written `inputSchema` via `schemaWithExtraArgs('start_work_order', 'scheduler', {...})` in `src/farmbench/tools/registry/scheduler.ts:302-323`; refresh `src/farmbench/api-manifest.json`. Keep `machineCapabilityVerdict` as the sole authority.
- **Positive regression:** send `operation='construct'`, `structureId`, `requiredAttachmentId=<bucket machine id>`, bind the bucket → order runs and structure condition rises by exactly 10.
- **Negative regression:** same order but bind the blade → `IMPLEMENT_INCOMPATIBLE`, no condition change, no charge.

## SLB-02 — Medium — configure-before-bind workflow refused

- **Finding:** `src/farmbench/tools/registry/machinery-configure.ts:143-165` refuses a single-capability/loader attachment when neither `operation` nor a live bound work order is present, returning `IMPLEMENT_INCOMPATIBLE` with `enablingTool: start_work_order`. The advertised configure-then-bind path is therefore reversed; an agent must create/bind an order first. `checkMachineConfigure` itself (`src/farmbench/engine/machinery.ts:701-794`) is capable of validating `operation='construct'` without a live order.
- **Fix:** in `registry/machinery-configure.ts:147-165`, accept an explicit `operation` for loader attachments as sufficient (drop the `liveOrderForMachine === undefined` clause when `operationArg !== undefined`), or update the tool description to publish the required two-step ordering.
- **Positive regression:** `configure_machine` with `operation='construct'` and a bucket attachment succeeds with `switchHours = 0.5`, `switchKm = 4`.
- **Negative regression:** same call with no `operation` and no live order still returns `IMPLEMENT_INCOMPATIBLE`.

## SLB-03 — Medium — entity economics and repeatability not evidenced

- **Finding:** no published fixed-seed 365-day path buys/uses/resells this attachment, and no per-attachment profit figure exists. Root `README.md:3-5` explicitly limits the scripted-year artifact to reproducibility evidence. A source-only audit cannot establish economic viability.
- **Fix:** add a seed-1 entity driver and a scored lens in `src/farmbench/runner/lifecycle-drivers.ts` / `src/farmbench/runner/scenario-library.ts` that buys a bucket, completes one construct order and resells, publishing entity margin and year-2 hours/condition continuity in `docs/reference/scripted-year-baseline.json`.
- **Positive regression:** the lens reports a positive, recomputed entity margin and persistent hours/condition.
- **Negative regression:** a caller-supplied price or condition gain cannot change the reported margin.

## SLB-04 — Low — fuel attribution and published rate drift

- **Finding:** prompt premise ("5 L/h from the loader's 70 L tank") is stale. `registry/machinery.ts#loaderFuelStamp` (`:159-174`) stamps a 70 L tank on **every** loader-family machine including the bucket; the bucket's catalog `fuel_l_per_hour` and `fuel_capacity_l` are null (`equipment.json:456,463`), so the burn rate comes from `machinery-system.ts#FALLBACK_BURN_L_PER_H['loader'] = 5` (`:100-106`) and the debit is against the bucket's own machine. `get_machinery_status` publishes `pumpRateLPerHour: null` for the bucket (`:833-835`), hiding the effective fallback.
- **Fix:** either resolve the power unit's published 5 L/h tank in `loaderFuelStamp`/`fuelRateLPerHour` and document shared-tank semantics, or publish the effective fallback rate in `get_machinery_status` via a state/catalog-derived field.
- **Positive regression:** status reports the rate actually debited and fuel draw matches that rate.
- **Negative regression:** an empty bucket tank blocks work without charging wear/hours.

## SLB-05 — Low — repair quote basis documentation drift

- **Finding:** `lat.md/machinery-labor.md:15` states repair quotes scale from `fullConditionValueCents`; current `machinery.ts#dealerRepairQuoteCents` (`:875-885`) passes `resaleValueAtCondition(machine, machine.condition)` (full basis × condition) into `repairQuoteCents`. `repairValueGainCents` uses the stable full basis, so the two readouts use different bases by design.
- **Fix:** update the doc to name both bases, or route the quote through `fullConditionValueCents` if a single basis is intended (`machinery.ts:855-885`).
- **Positive regression:** quoted cost and NAV uplift reconcile in the sale result.
- **Negative regression:** repairing a low-condition machine cannot compound NAV above its full-condition basis.

## Verified present (no finding)

Catalog identity/prices/lead (`equipment.json:439-464`), `EQUIPMENT_OPERATIONS` `construct` (`equipment.ts:28`), used mint 58/2000 h (`registry/machinery.ts:1192-1194`), switch constants (`machinery.ts:634,639`), wear/grounded/cold helpers (`machinery.ts:131-175,232-255,509,578-580,1307-1348`), construct completion (`crop-operations.ts:1211-1219`, `infrastructure-assets.ts:940-1008`), per-machine NAV (`scoring.ts:549-550`), lien and balance guards (`lender.ts:661-691`, `ledger.ts:141-168`).
