# Findings and fixes — greenhouse specialty crop farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### GRH-01 — High — protected-cultivation economics unproven

**Finding (source-verified).** No fixed-seed margin shows structure + line capital and nightly energy are repaid within 365 days. The reference is a mixed crop-and-layer artifact unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 two-cycle protected-cultivation driver with a positive NAV assertion and a catalog-estimated payback in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Positive regression scenario (proposed).** two cycles repay capital and end with positive NAV.

**Negative regression scenario (proposed).** a failed identity/standing gate posts no cash.

### GRH-04 — Medium — postharvest capacity and source-lot provenance under-observed

**Finding (source-verified).** `postharvest.ts#processHarvestLot:398` consumes its source lot and mints a positive `*-GRADED` lot, but `get_postharvest_status` does not project pending raw pounds against daily line capacity, and no `confirmLotId` guard was found when several raw lots match.

**Fix.** Add `pendingRawLb`, `capacityLbPerDay`, `projectedProcessingDays` to postharvest status and require `confirmLotId` for ambiguous processing.

**Positive regression scenario (proposed).** two nights process 1,000 lb into two `*-GRADED` lots.

**Negative regression scenario (proposed).** a second process attempt on a consumed lot returns `SOURCE_CONSUMED` with no mint.

### GRH-02 — Low — protected Night owner differs from cited symbol

**Finding (source-verified).** The prompt expects `advanceProtectedNight` wired via `engine/labor-system.ts#createLaborSystem`. Current source calls it from `engine/automation.ts#runNightAutomations:636`, invoked by `engine/scheduler/index.ts#runScheduler`; `advanceGreenhouseNight` *is* called by `labor-system.ts:698`. The capability is live, but the cited owner is stale. Low because no loop is broken.

**Fix.** Consolidate both Night passes under `runNightDomainPasses` in `engine/labor-system.ts`, or update `lat.md/crop-operations.md`/stage docs to name `runNightAutomations`. Add an assertion that one covered acre incurs exactly one energy posting per Night.

**Positive regression scenario (proposed).** both climate and structure Night effects advance in one Night tick.

**Negative regression scenario (proposed).** removing the scheduler automations branch leaves `advanceProtectedNight` reachable from a single owner.

### GRH-03 — Low — sticky-card observations advisory but unlabeled

**Finding (source-verified).** `greenhouse-climate.ts#scoutGreenhouse:410` publishes bounded, noisy sticky counts. `observe-views.ts:1941-1951` now publishes `stickyCount` alongside state-derived `diseaseFactor` (`greenhouseDiseaseFactor`), closing the stale "disease factor absent" half. The sticky rows are still not marked advisory — the `advisory` field at `observe-views.ts:1346` belongs to bin dust fire risk, not sticky cards — so an agent may treat noise as authoritative.

**Fix.** Label sticky-card rows `advisory: true` in `engine/observe-views.ts` and keep `diseaseFactor` as the authoritative pressure signal.

**Positive regression scenario (proposed).** observation shows both noisy cards (advisory) and the authoritative disease factor.

**Negative regression scenario (proposed).** duplicate scouting does not double-count pressure.

### GRH-05 — Low — transplant expiry invisible at selection time

**Finding (source-verified).** `transplants.ts#useTransplantBatch:206` validates batch ids/cells/expiry and is called from `createPlantingWorkOrder`. `tools/registry/greenhouse.ts:227` now publishes `transplantAlerts` (stale "no alerts" half fixed), but `get_field_status` still lacks `expiryDay`/`cellsRemaining`/`compatibleCrops`, and expiry rejection data does not carry them.

**Fix.** Publish `expiryDay`, `cellsRemaining`, `compatibleCrops` in `get_field_status` and include them in expiry rejection data with `enablingTool: 'raise_transplants'`.

**Positive regression scenario (proposed).** a ready batch is consumed once at completion with the establishment bonus.

**Negative regression scenario (proposed).** an expired batch returns a specific code with `enablingTool: raise_transplants`.

## Resolved since the prior audit

No previously-open finding was fully closed in this remediation window; partial improvements are noted on the still-open findings above.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Changed files: `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/tools/registry-work-order-planting.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
