# Consolidated findings and fixes (v3 re-analysis)

Actionable index across the eight stage documents. **Probe** = reproduced with a live dispatcher probe on seed `1` (files `/tmp/opencode/probe-sprayer-*.ts`); **code-read** = confirmed by direct source inspection. All line numbers are from the current tree. This scenario had no v1/v2 audit folder, so there are no per-finding v1/v2 mappings; F-01 and F-10 are cross-persona gaps already recorded in `lat.md/testing-readiness` and `lat.md/agent-readiness` and confirmed still open here.

## Bottom line

The hygiene bookkeeping path is live and safe (the post-v2 `manage_sprayer clean` snapshot crash is FIXED), but the persona's flagship mechanic - uncleaned-changeover detection - cannot engage because residue is never written at work-order completion. Pollinator notices and storage decay are display-only, standard label checks never block and mis-handle four context fields, same-mode resistance is absent in the standard ruleset, and no hygiene-focused year is profitable. Twelve findings: one Critical still-open, five High (four NEW, one still-open), six Medium (five NEW, one FIXED).

## Critical

### F-01 - Residue never written at spray completion; changeover gate dead in normal play (still-open, probe + code-read)

- **Where:** `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (`:1053-1065`, machineId nulled at `:1062`); `src/farmbench/engine/scheduler/index.ts:1244` (settlement after completion); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:759-793`, early return on `machineId === null` at `:785-792`, `recordSprayResidue` at `:787`); `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` (`:220-233`), `#recordSprayResidue` (`:196-217`).
- **Evidence:** probe `probe-sprayer-p2.ts`: after a completed broadleaf spray on `sprayer_pull_60ft`, hygiene machines stayed `[{machineId:'sprayer_pull_60ft'}]` (no residue) and a following grass spray on the same machine returned `OK` with a new work order - no `UNCLEANED_CHANGEOVER`. Probe `probe-sprayer-p3.ts` injected residue via `recordSprayResidue` and the same grass spray then correctly returned `UNCLEANED_CHANGEOVER`, proving the gate logic works but is unwired. Also recorded in `lat.md/testing-readiness#Guard coverage`.
- **Fix:** add `sprayerMachineId` to `effectData` at booking (`registry-work-orders.ts:1100-1117`) and read `effectData.sprayerMachineId ?? order.machineId` in `applySprayWorkOrder` instead of returning early (`crop-operations.ts:785-792`). Restore `recordSprayResidue` so changeover detection, override enforcement, and the residue alert all engage.
- **Status:** still-open (Critical).

## High

### F-02 - Override alias split: `unclean_override` ignored (NEW, probe)

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:905` (reads only `input['uncleanOverride'] === true`); `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:201-220` (no snake mapping); `src/farmbench/tools/input-schema-fallbacks.json` `spray_field` advertises `unclean_override`.
- **Evidence:** probe `probe-sprayer-p3.ts` with injected residue: `unclean_override:true` -> `UNCLEANED_CHANGEOVER`; `probe-sprayer-p3b.ts` with `uncleanOverride:true` -> `OK` with `effectData.uncleanOverride:true`.
- **Fix:** accept both spellings at `:905` and add `unclean_override: 'uncleanOverride'` to `TOOL_ARG_ALIASES`.
- **Status:** NEW (High).

### F-03 - Pollinator notice and storage efficacy are display-only (NEW, probe + code-read)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators:376-407`, `#storageEfficacyFactor:446-461`; `src/farmbench/tools/registry/sprayer-hygiene.ts:150-155` (only consumer of efficacy); `src/farmbench/tools/work-order-label-checks.ts:157-158` (pollinator check ignores notices); `src/farmbench/engine/crop-operations.ts:598-604` (settlement ignores storage efficacy).
- **Evidence:** grep confirms no reader of the notice seam outside `status`; probe `probe-sprayer-storage.ts` showed efficacy 0.783 after expiry but no change to any spray outcome.
- **Fix:** require a current-year notice for bloom sprays in `applySprayLabelChecks` and credit it in `applySprayDriftComplaints`; multiply settlement `baseEfficacy` by `storageEfficacyFactor` with an override that records a violation.
- **Status:** NEW (High).

### F-04 - Standard label checks price but never block; context omitted (NEW, probe + code-read)

- **Where:** `src/farmbench/tools/registry-work-orders.ts:1080-1117` (always books); `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks:85-213` (`:166-174` ignores `first.allowed`; `:147-163` omits `distanceToSensitiveM`/`harvestDay`/`hoursSinceApplication`/`plantBackElapsedDays`; `:18-47` drops CROP_UNLABELED/STAGE_WINDOW); `src/farmbench/engine/application-constraints.ts#checkApplicationLabel:340-468`, `#bufferMet:173`, `#plantBackMet:255-263`; `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS:226-232` (realism-only block).
- **Evidence:** probe `probe-sprayer-p2.ts`: warnings `rainfast_not_met`, `plant_back_interval`, `under_rate` on a booked spray; every labelled spray records `plant_back_interval` although no elapsed-day context was supplied; no standard spray was ever refused for a label cut.
- **Fix:** pass the four missing legal-context fields; gate PLANT_BACK on known elapsed; decide and document block-vs-price policy; map the two missing reasons to violation kinds.
- **Status:** NEW (High).

### F-05 - Same-mode resistance not modeled in standard ruleset (NEW, code-read)

- **Where:** `src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:90, 121-132` (uses `sprayApplications * 0.05`); `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1307-1328`, `#RESISTANCE_SAME_MODE_TRIP:1296`; live only at `src/farmbench/engine/spatial-nutrients-spray-health.ts:730-743` (realism) and `pests.ts:552-580` (projection).
- **Fix:** track per-field per-mode streaks and feed `resistanceFactorAfterSpray` into standard settlement and the booking gate.
- **Status:** NEW (High).

### F-10 - No closed profitable hygiene year (still-open, probe + artifact)

- **Where:** `docs/reference/scripted-year-baseline.json:20` (seed 1 -5,634,594c); `scripts/check-reference-year.ts` (no profitability floor); `src/farmbench/engine/scoring.ts#scoreFarmRun` (no hygiene NAV bucket); `src/farmbench/engine/profit-opportunities.ts` (no hygiene lever).
- **Evidence:** probe `probe-year.ts`: 365-day seed-1 hygiene routine, 1460 ticks, `outcome: completed`, `profitCents: -5,425,987`, `profitable: false`.
- **Fix:** calibrate fixed costs/yields and add a profitability floor (external-data decision per `lat.md/agent-readiness`); add a hygiene compliance signal to conduct/stewardship and a lever to `get_profit_levers`.
- **Status:** still-open (High).

## Medium

### F-06 - `rateLPerAc` alias ignored; catalog/label rate conflict (NEW, probe + code-read)

- **Where:** `src/farmbench/tools/registry-work-orders.ts:886-897`; `src/farmbench/catalog/data/products/crop_protection.json:12` (1.5 L/ac "label rate"); `src/farmbench/engine/application-constraints.ts:517-530` (max 2.5 L/ac).
- **Evidence:** probe `probe-spray-args.ts`: `rateLPerAc:1.5` -> `VALIDATION_ERROR {field:'rate_l_ac'}`; `rate_l_ac` works. A 1.5 L/ac spray is flagged `under_rate` because 1.5 < 0.85 x 2.5.
- **Fix:** add `input['rateLPerAc']` to the handler expression and reconcile catalog notes with `CROP_PROTECTION_LABELS` maxima.
- **Status:** NEW (Medium).

### F-07 - Contamination is field-keyed and survives cleanout (NEW, probe + code-read)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#recordContamination:240-269`, `#cleanSprayer:277-319`; `src/farmbench/engine/crop-operations.ts:598-604, 776-784`.
- **Evidence:** probe `probe-sprayer-p2.ts`: after `clean` on day 6, `contaminationByField` unchanged; engine probe `probe-contam.ts` showed hits on seed-1 days 3/5/7 capped at 0.2.
- **Fix:** clear per-field contamination on verified cleanout or key it by `(fieldId, machineId, yearIndex)`; debit the override pass itself by reading post-roll state.
- **Status:** NEW (Medium).

### F-08 - Seam created only by `register`; no enabling hints; arbitrary ids accepted (NEW, probe + code-read)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor:114-116`, `#registerSprayer:168-193`, `#inventoryPesticide:418`, `#disposeRinsate:330`, `#notifyPollinators:384`; `src/farmbench/tools/registry/sprayer-hygiene.ts:128-158`.
- **Evidence:** probe `probe-sprayer-p1b.ts`: `inventory` as first call on a fresh run crashed/failed until `register` preceded it.
- **Fix:** return `NOT_FOUND` with `enablingTool: 'manage_sprayer register'`; validate machine id against `state.machinery.machines`.
- **Status:** NEW (Medium).

### F-09 - `fungicide-blight` missing from `PRODUCT_MODE` (NEW, probe + code-read)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE:17-22`; `src/farmbench/catalog/data/products/crop_protection.json:45-54`.
- **Evidence:** probe `probe-sprayer-p1.ts`: `inventory {productId:'fungicide-blight'}` -> `VALIDATION_ERROR`.
- **Fix:** add `'fungicide-blight': 'fungicide'` to `PRODUCT_MODE`.
- **Status:** NEW (Medium).

### F-11 - Hygiene has no community-standing effect (NEW, code-read)

- **Where:** `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:215-292`; `src/farmbench/engine/community.ts#recordNeighbourComplaint:195-209`.
- **Fix:** scale complaint odds by cleanliness and credit a filed pollinator notice on the beekeeper branch.
- **Status:** NEW (Medium).

### F-12 - `manage_sprayer clean` no longer throws in `snapshot()` (FIXED, probe + code-read)

- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer:277-319` (rest-destructure at `:295-306`); dispatcher post-call `snapshot()` in `src/farmbench/runner/dispatcher.ts`.
- **Evidence:** probe `probe-sprayer-p2.ts`: `clean` OK with `costCents:4000`, followed by normal phase advancement and scoring with no `Canonical JSON ... undefined` throw.
- **Status:** FIXED (verified on current code); retained to record the verified post-v2 state.

## What is confirmed working (do not break)

- All named tools are registered and reachable on seed 1: `manage_sprayer` (register/clean/rinsate/notify/inventory/status), `spray_field`, `order_input`, `get_observation`, `get_community`, `get_weather_forecast`, `get_field_status`, `get_profit_levers`.
- `PRODUCT_MODE`, `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `notifyPollinators`, `inventoryPesticide`, `storageEfficacyFactor`, `recordContamination`, `contaminationFactor`, and `sprayerHygieneAlerts` are real, bounded functions with matching tool exposure and schema keys for the documented argument spellings.
- Legal rinsate posts exactly 1,500c; cleanout posts exactly 4,000c; illegal rinsate detection/fine is seeded and deterministic; storage efficacy decays to a 0.5 floor and surfaces an alert; residue risk and expired-stock alerts reach `buildObservation`.
- `checkApplicationLabel` is a complete, typed engine; the realism zoned path genuinely blocks on PHI/REI/PLANT_BACK/BUFFER; REI override has a real illness/violation consequence; drift complaints and neighbour standing are real state mutations.
- The hygiene seam survives a full 365-day run under the invariant gate (1460 ticks, no throw).

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
/workspace/.tools/bun /tmp/opencode/probe-sprayer-p2.ts
```

Add a hygiene-focused probe that, on seed 1: registers a sprayer, orders two incompatible products, sprays the first to completion, asserts the second is refused with `UNCLEANED_CHANGEOVER`, accepts `unclean_override` (and its snake alias), settles it, asserts `contaminationByField` is populated and reduces efficacy, files a pollinator notice and asserts a bloom spray is gated, stores expired chemistry and asserts the efficacy debit reaches settlement, disposes rinsate legally/illegally and asserts the fine posting, and runs 365 days asserting no dispatcher throw and a positive profit floor.
