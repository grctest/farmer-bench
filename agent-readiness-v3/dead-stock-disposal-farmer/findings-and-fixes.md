# Findings and fixes — dead-stock and disposal farmer (v3)

There is no `agent-readiness/dead-stock-disposal-farmer/` or `agent-readiness-v2/dead-stock-disposal-farmer/` folder; this prompt is new, so all `DS-*` findings are NEW and derived from current code and seed-1 probes. `F-*` items are post-v2 remediation claims verified as fixed in the current tree, recorded for context. Findings are severity-ranked; every fix names the current file and symbol.

## Critical

### DS-01 — Compounding and filth-route outbreak are `realism_v1`-only (NEW)

The persona's core edge — beat compounding charges and pathogen risk — is off on the default public run. `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding:1053` returns state unchanged unless `rulesetId === 'realism_v1'` (`:1058-1060`), while `createRun({ seed: '1' })` defaults to `standard` (`src/farmbench/engine/run-config.ts:194`, `src/farmbench/engine/facade.ts:90`). The Night call at `src/farmbench/engine/finance-system.ts:110` therefore executes a no-op for scoring. Seed-1 `standard` probe: 8 undisposed deaths over 25 days, zero `DISPOSAL_COMPOUND` notices, zero compounding fines; the same setup under `realism_v1` produced 15 notices, 314,888c fines, and an `enteric` outbreak by day 26. `lat.md/livestock-systems.md#Welfare and husbandry` and `lat.md/finance-night.md` describe the pass as live without a default-run caveat.

Fix: make an explicit comparability decision — promote `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts:37`) into the `standard` Night set with a golden update, or require `realism_v1` in the scenario/task contract so this persona is never scored on `standard`. Until then, publish a `get_run_config` warning that the disposal tree is inactive.

## High

### DS-02 — First mortality on a care-less `standard` herd writes no death movement (NEW)

`src/farmbench/engine/livestock-tick.ts:979-992` writes a `death` movement only when `herd.care !== undefined || realismLedger`. With default `standard` and no prior care task, the first carcasses never enter `herd.movements`, which is the sole input to disposal clocks (`src/farmbench/engine/livestock-husbandry.ts#disposalClock:916`, `#staleDisposalClock:991`). Seed-1 probe: head 60→0 with zero death records until a `husbandry_task` created a care ledger; then 8 death records appeared by day 11.

Fix: remove the `herd.care !== undefined` precondition at `src/farmbench/engine/livestock-tick.ts:983`, or have `registerPredation` (`src/farmbench/engine/predation.ts:161`) create a minimal care ledger. Death bookkeeping should not depend on prior care actions.

### DS-03 — No disposal clock or deadline in the agent-facing surface (NEW)

`src/farmbench/engine/observe.ts#buildObservation` contains no `dispose`/`dead stock`/`carcass`/`inspection` reference; `alerts` (`:909-945`) and `deadlines` (`:947-959`) omit disposal. `src/farmbench/tools/registry/foundation.ts#herdStatus` reports only `movements: herd.movements?.length` (`:174`), and `src/farmbench/engine/care.ts#careStatus:213-251` tracks no `dispose` age. The agent cannot see a pending carcass or its clock, violating section 4's "surface before charges compound" requirement.

Fix: add `lastDisposeDays`/`undisposedDeaths` to `#careStatus`; publish a disposal alert with `daysSinceDeath`, `hoursRemaining`, `deadlineCode`, and `enablingTool: 'husbandry_task'` from `#buildObservation` using `src/farmbench/engine/livestock-husbandry.ts#disposalClock` / `#staleDisposalClock`.

### DS-04 — Waste inspection is dead code (NEW)

`wasteInspectionOutcome` (`src/farmbench/engine/waste-system.ts:516`), `sampleWasteDutiesForInspection` (`:451`), `wasteStandingHit` (`:233`), `wasteDutyTotalCents` (`:241`), `wasteDutyCostCents` (`:97`), `pollutionLiabilityCents` (`:485`), and `WASTE_DUTY_REGULATIONS` (`:381`) have no live callers; no inspection tool exists in the 401-tool registry (`inspectionLotteryNight` at `src/farmbench/engine/finance-system.ts:109` is crop lots). No sample, standing hit, or inspection outcome ever occurs.

Fix: add a `wasteInspectionNight` opener beside `advanceWasteNightTick` in `src/farmbench/engine/finance/lending-night.ts`, a read-only `get_waste_inspection` tool in `src/farmbench/tools/registry/operations.ts`, and publish the outcome in `#buildObservation`.

### DS-12 — No profitability floor (still-open, external data)

`docs/reference/scripted-year-baseline.json` seed 1: `profitCents: -5,634,594`, `profitable: false`. `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` keeps fixed-cost/yield calibration open for external economic data; a disposal edge of hundreds of cents cannot close a $56k structural loss.

Fix: external fixed-cost/yield calibration (do not invent constants locally), then re-baseline the reference year.

## Medium

### DS-05 — Notice-to-comply fine helpers are unreachable (NEW)

`NOTICE_TO_COMPLY_DAYS` (`src/farmbench/engine/waste-system.ts:25`), `#noticeToComplyDeadline` (`:181`), `#noticeToComplyPassed` (`:187`), and `#noticeFineCents` (`:196`) have no callers outside `src/farmbench/public/engine-operations.ts:245`. No notice entity accrues the published fine.

Fix: in `advanceWasteNightTick` (`:251`), record an issued day on `extendedSystems.waste` for overdue duties and call `noticeFineCents` once per notice with a balanced `fines`/`cash` posting.

### DS-06 — Two disconnected method taxonomies; predation dispose is free and unsettled (NEW)

`manage_predation action=dispose` (`src/farmbench/tools/registry/predation.ts:70-88`) accepts `render|compost|bury`; `#chooseDisposalMethod` (`src/farmbench/engine/predation.ts:303`) only writes a string and returns `costCents: 0` (`:316`), with no care task or ledger posting. The settling path `husbandry_task task=dispose` (`src/farmbench/tools/registry/animal-care.ts:325-398`) accepts `renderer|compost` and never reads `herd.predation.disposalMethod`. Probe: `bury` choice changed no cash and left `dispose` task count at 0.

Fix: alias `render`/`renderer`, have `husbandry_task` read `herd.predation?.disposalMethod` when no method is supplied, persist the settled method on herd state, and either post a price in `chooseDisposalMethod` or rename it `set_disposal_preference`.

### DS-07 — "Severity-scaled" deadline is hard-coded 0.5 / 48 h (NEW)

`deadStockDeadlineHours(0.5) = 48` h, and every live caller passes `0.5`: `src/farmbench/engine/livestock-husbandry.ts:946`, `:1009`, `:981`. The `DISPOSAL_LATE` note says "past the 72 h rule" (`:951`) while `lat.md/environmental-systems.md#Waste handling` promises 24–72 h scaled by severity.

Fix: thread a severity derived from herd condition at death ordinal through `#disposalClock` and `#staleDisposalClock` into `deadStockCompliance`, and correct the note text.

### DS-08 — Delay is unpunished unless the agent calls dispose; fine is flat (NEW)

`LATE_DISPOSAL_FINE_CENTS = 15_000` (`src/farmbench/engine/livestock-husbandry.ts:909`) is charged only inside `husbandry_task dispose` (`src/farmbench/tools/registry/animal-care.ts:399-405`). Seed-1 `standard` probe: 25 days of undisposed stock produced no late fine; the fine is flat, not day- or severity-scaled.

Fix: accrue an unconditional per-night overdue dead-stock duty/fine in the Night pass (`advanceWasteNightTick` or a new `deadStockDutyNight`) sized by days late, and keep the action-time fine only as an additional compliance charge.

### DS-09 — Compost gate and perverse risk trade (NEW)

Compost is the cheap settled method (1,500c vs 5,000c) but `src/farmbench/engine/predation.ts#predationRisk:244` multiplies kill probability by 1.1 for `compost`; `husbandry_task` compost requires a fresh bedding pile (`:361-382`) and returned `COMPOST_COLD` on a fresh herd where `manage_predation` compost had already returned `OK`. Burial (the lower-pathogen option at `predation.ts:481`) is rejected by the settling tool.

Fix: make compost neutral/protective in `predationRisk`, align the bedding gate with `manage_predation action=hygiene`'s `recordCareTask` calls (`src/farmbench/tools/registry/predation.ts:343-344`), and accept all three methods in the settling tool.

### DS-10 — Spill deadline and rider liability not consulted (NEW)

`SPILL_RESPONSE_HOURS`/`spillResponseMet` (`src/farmbench/engine/waste-system.ts:28,136`) are unused; `advanceWasteNightTick` penalizes every uncontained spill regardless of elapsed hours. `record_spill` hardcodes `reportingThresholdStatus: 'unconfigured'` (`src/farmbench/tools/registry/operations.ts:216`) and `pollutionLiabilityCents` is only called from the unreachable inspection helper (`waste-system.ts:543`).

Fix: call `spillReportable` in `record_spill`, `spillResponseMet` in `advanceWasteNightTick`, and `pollutionLiabilityCents` on the posted penalty.

### DS-11 — Misleading dispose cost in result data (NEW)

`husbandry_task dispose` reports `costCents: 2500` (care spec, `src/farmbench/tools/registry/animal-care.ts:448`) while posting 7,500c (spec + 5,000c renderer, `:391-397`). Probe confirmed.

Fix: report the total method + spec cost, or add a `methodCents` and `totalCents` alongside `costCents`.

## Verified fixed context (F items)

- **F-01 FIXED** — fallback schemas expose `action`/`herdId`/`method` on both disposal tools; probe passed all arguments through `invokeTool` without validation errors (`lat.md/tool-domains.md#Schema fallbacks`, `src/farmbench/tools/input-schema-fallbacks.ts`).
- **F-02 FIXED** — `DISPOSAL_COMPOUND` notices carry a unique day id (`src/farmbench/engine/livestock-husbandry.ts:1129-1145`); 15 nights produced 15 distinct notices, matching `src/farmbench/core/ids.ts#uniqueNoticeId` intent.
- **F-03 FIXED** — predation kills append a `death` movement to the shared ledger (`src/farmbench/engine/predation.ts:438-447`), so disposal clocks see them once a death is recorded; confirmed by the `realism_v1` probe.

## Fix order

1. DS-01 (ruleset decision) and DS-02/DS-03 (visibility) — without these the tree cannot be played at all.
2. DS-04/DS-05 (inspection and notices), DS-06 (unified method), DS-08 (cost of delay).
3. DS-07/DS-09/DS-10/DS-11 (calibration and reporting).
4. DS-12 (external economic calibration), then re-baseline the reference year.
