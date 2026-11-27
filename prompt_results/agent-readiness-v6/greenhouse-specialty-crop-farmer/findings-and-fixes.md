# Findings and fixes — greenhouse / protected high-value crop farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## GRH-01 — High — protected-cultivation economics unverified

**Finding (source-verified + committed-artifact).** No fixed-seed margin shows structure + line capital and nightly energy are repaid within 365 days. The published reference is a mixed crop-and-layer artifact, unprofitable on seed 1 (`README.md:3–5`). No dispatcher probe was run.

**Fix.** Add a seed-1 two-cycle protected-cultivation driver with a positive NAV assertion and a catalog-estimated payback in `tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: two cycles repay capital and end with positive NAV. Negative: a failed identity/standing gate posts no cash.

## GRH-02 — Medium — protected Night owner differs from cited symbol

**Finding (source-verified).** The prompt expects `advanceProtectedNight` to be wired via `engine/labor-system.ts#createLaborSystem`. Current source calls it via `engine/automation.ts#runNightAutomations` (line 634), which is invoked by `engine/scheduler/index.ts#runScheduler` (line 1858). `advanceGreenhouseNight` *is* called by `labor-system.ts:698`. The capability is live, but the cited owner is stale.

**Fix.** Consolidate both Night passes under `runNightDomainPasses` in `engine/labor-system.ts`, or update `lat.md/crop-operations.md`/stage docs to name `runNightAutomations`. Add an assertion that one covered acre incurs exactly one energy posting per Night.

**Regression scenarios.** Positive: both climate and structure Night effects advance in one Night tick. Negative: removing the scheduler automations branch leaves `advanceProtectedNight` reachable from a single owner.

## GRH-03 — Medium — sticky-card observations advisory but unlabeled

**Finding (source-verified).** `scoutGreenhouse` (`engine/greenhouse-climate.ts`) publishes bounded, noisy sticky counts; `greenhouseDiseaseFactorForDay` (`:215`) is the state-derived pressure signal used by observation and tools. The response does not mark sticky counts advisory.

**Fix.** Label sticky-card rows `advisory: true` in `buildObservation` and add the state-derived `diseaseFactor`/`beneficialPressureFactor` alongside them.

**Regression scenarios.** Positive: observation shows both noisy cards and the authoritative disease factor. Negative: duplicate scouting does not double-count pressure.

## GRH-04 — Medium — postharvest capacity and source-lot provenance under-observed

**Finding (source-verified).** `processHarvestLot` (`engine/postharvest.ts:397`) consumes its source lot; `get_postharvest_status` does not project pending raw pounds against daily line capacity, and the tool has no `confirmLotId` guard when several raw lots match.

**Fix.** Add `pendingRawLb`, `capacityLbPerDay`, `projectedProcessingDays` to postharvest status and require `confirmLotId` for ambiguous processing.

**Regression scenarios.** Positive: two nights process 1,000 lb into two `*-GRADED` lots. Negative: a second process attempt on a consumed lot returns `SOURCE_CONSUMED` with no mint.

## GRH-05 — Low — transplant batch expiry invisible at selection time

**Finding (source-verified).** `useTransplantBatch` (`engine/transplants.ts`) validates batch ids/cells/expiry and is called from `createPlantingWorkOrder`, but expiry is not projected in `get_field_status` or transplant alerts (the helper itself is not a registered tool).

**Fix.** Publish `expiryDay`, `cellsRemaining`, `compatibleCrops` in field status and include them in expiry rejection data.

**Regression scenarios.** Positive: a ready batch is consumed once at completion with the establishment bonus. Negative: an expired batch returns a specific code with `enablingTool: raise_transplants`.

## Verified working (no finding)

- Four orientation tools registered (`crop-animal-expansion.ts`, `greenhouse.ts`, `observability.ts`).
- `buildProtectedStructure`, `enableGreenhouseClimate`, `setGreenhouseClimate`, `set/advance` climate helpers are tool-backed with live Night callers (`labor-system.ts:698`, `scheduler/index.ts:1858`).
- `frostBufferC`/`protectedYieldFactor` feed agronomy settlement (`agronomy.ts:1274,1349`).
- `raiseTransplants`/`useTransplantBatch` reach normal planting settlement (`crop-completion.ts:2633`).
- Postharvest lines consume source lots and mint positive `*-GRADED` lots (`postharvest.ts:397`).
- All sale outlets use `settledLotPriceCents` and ignore caller prices (`markets-specialty.ts:1299`).
- Protected-field bounds in `assertGreenhouseState` (`state/invariants-extra.ts:1006`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
