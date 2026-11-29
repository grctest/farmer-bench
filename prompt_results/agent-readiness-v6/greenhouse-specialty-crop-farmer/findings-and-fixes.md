# Findings and fixes — greenhouse / protected high-value crop farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each finding was re-derived from current source.

## GRH-01 — High — protected-cultivation economics unproven (STILL OPEN)

**Finding (source-verified + committed-artifact).** No fixed-seed margin shows structure + line capital and nightly energy are repaid within 365 days. The reference is a mixed crop-and-layer artifact unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 two-cycle protected-cultivation driver with a positive NAV assertion and a catalog-estimated payback in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: two cycles repay capital and end with positive NAV. Negative: a failed identity/standing gate posts no cash.

## GRH-02 — Low — protected Night owner differs from cited symbol (STILL OPEN, documentation drift)

**Finding (source-verified).** The prompt expects `advanceProtectedNight` wired via `engine/labor-system.ts#createLaborSystem`. Current source calls it from `engine/automation.ts#runNightAutomations:636`, invoked by `engine/scheduler/index.ts#runScheduler`; `advanceGreenhouseNight` *is* called by `labor-system.ts:698`. The capability is live, but the cited owner is stale. Low because no loop is broken.

**Fix.** Consolidate both Night passes under `runNightDomainPasses` in `engine/labor-system.ts`, or update `lat.md/crop-operations.md`/stage docs to name `runNightAutomations`. Add an assertion that one covered acre incurs exactly one energy posting per Night.

**Regression scenarios.** Positive: both climate and structure Night effects advance in one Night tick. Negative: removing the scheduler automations branch leaves `advanceProtectedNight` reachable from a single owner.

## GRH-03 — Low — sticky-card observations advisory but unlabeled (STILL OPEN, partial)

**Finding (source-verified).** `greenhouse-climate.ts#scoutGreenhouse:410` publishes bounded, noisy sticky counts. `observe-views.ts:1941-1951` now publishes `stickyCount` alongside state-derived `diseaseFactor` (`greenhouseDiseaseFactor`), closing the stale "disease factor absent" half. The sticky rows are still not marked advisory — the `advisory` field at `observe-views.ts:1346` belongs to bin dust fire risk, not sticky cards — so an agent may treat noise as authoritative.

**Fix.** Label sticky-card rows `advisory: true` in `engine/observe-views.ts` and keep `diseaseFactor` as the authoritative pressure signal.

**Regression scenarios.** Positive: observation shows both noisy cards (advisory) and the authoritative disease factor. Negative: duplicate scouting does not double-count pressure.

## GRH-04 — Medium — postharvest capacity and source-lot provenance under-observed (STILL OPEN)

**Finding (source-verified).** `postharvest.ts#processHarvestLot:398` consumes its source lot and mints a positive `*-GRADED` lot, but `get_postharvest_status` does not project pending raw pounds against daily line capacity, and no `confirmLotId` guard was found when several raw lots match.

**Fix.** Add `pendingRawLb`, `capacityLbPerDay`, `projectedProcessingDays` to postharvest status and require `confirmLotId` for ambiguous processing.

**Regression scenarios.** Positive: two nights process 1,000 lb into two `*-GRADED` lots. Negative: a second process attempt on a consumed lot returns `SOURCE_CONSUMED` with no mint.

## GRH-05 — Low — transplant expiry invisible at selection time (STILL OPEN, partial)

**Finding (source-verified).** `transplants.ts#useTransplantBatch:206` validates batch ids/cells/expiry and is called from `createPlantingWorkOrder`. `tools/registry/greenhouse.ts:227` now publishes `transplantAlerts` (stale "no alerts" half fixed), but `get_field_status` still lacks `expiryDay`/`cellsRemaining`/`compatibleCrops`, and expiry rejection data does not carry them.

**Fix.** Publish `expiryDay`, `cellsRemaining`, `compatibleCrops` in `get_field_status` and include them in expiry rejection data with `enablingTool: 'raise_transplants'`.

**Regression scenarios.** Positive: a ready batch is consumed once at completion with the establishment bonus. Negative: an expired batch returns a specific code with `enablingTool: raise_transplants`.

## Verified working (no finding; source-verified)

- Four orientation tools registered (`crop-animal-expansion.ts`, `greenhouse.ts`, `observability.ts`).
- `buildProtectedStructure:209`, `enableGreenhouseClimate:90`, `setGreenhouseClimate` tool-backed with live Night callers (`labor-system.ts:698`, `automation.ts:636` via `runScheduler`).
- `frostBufferC:92`/`protectedYieldFactor:126` feed agronomy settlement (`agronomy.ts`).
- `raiseTransplants:121`/`useTransplantBatch:206` reach normal planting settlement (`crop-completion.ts`).
- Postharvest lines consume source lots and mint positive `*-GRADED` lots (`postharvest.ts:398`).
- All sale outlets use `settledLotPriceCents:205` and ignore caller prices.
- Protected-field bounds in `assertGreenhouseState` (`state/invariants-extra.ts`).

## Now-fixed / resolved since prior audit

No GRH finding was fully resolved. GRH-03 (`diseaseFactor` projection) and GRH-05 (`transplantAlerts`) partial fixes re-confirmed and retained as Low findings around their residual gaps.

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
