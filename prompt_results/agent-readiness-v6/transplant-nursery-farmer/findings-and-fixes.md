# Findings and fixes — transplant nursery (102)

Ranked per prompt §6. Prompt-resolved items re-verified in stages 01–02
(hand-off live, flower crops added, health field exists) are not re-reported;
F102-01 below is the narrowed residual of the prompt's still-open item.

## F102-01 — High: weather survival is cosmetic; frost failure roll is dead

- **Evidence (source-verified):** `transplantWeatherFactor` (0.9/0.95/1 by
  tMin) only scales the ≤2.5% establishment bonus (`transplants.ts:276-282,
  327-335`). Batch **health** now reaches population correctly (prompt note
  stale — `transplants.ts:81,356-395`, `labor-system.ts:842`,
  `crop-completion.ts:896-901`). But the frost gate's seeded stand-failure
  outcome `frostStandFailed` (risk 0.3/0.65,
  `registry-work-order-planting.ts:1364-1376`) has **no consumer** anywhere in
  engine completion (grep-verified: only writer + helper definition), and
  `plant_transplants` forwards no `frostOverride`, so frost mornings are a
  hard `FROST_RISK` stop with no recovery on the nursery tool while direct
  planting with override establishes at full population regardless of the roll.
- **Exact fix:** (1) in `crop-completion.ts#applyPlantCompletion`, consume
  `effectData.frostStandFailed`: when true, multiply
  `planterPopulationFactor` by `(1 − failedStandRisk)` (stamp both into
  effectData at `registry-work-order-planting.ts:1364-1376`, which already
  computes the risk) — or set the stand `failed`/`replantRecommended` when the
  seeded roll fires; (2) in `crop-animal-expansion.ts` `plant_transplants`
  invoke, forward optional `frostOverride` into the
  `createPlantingWorkOrder` input so the nursery path has the same disclosed
  override as `plant_field`; (3) fold `transplantWeatherFactor` into the
  stamped health at `transplants.ts:320-337` (effective health =
  batch health × weather factor) so sub-gate cold still thins the stand.
- **Proposed positive regression:** healthy potato batch, planting-day
  tMin in (0,2 °C] with override → stand populationFactor reduced by the
  failed-stand risk band (assert `< 1` and `> 0`), bonus reduced; batch
  consumed once.
- **Proposed negative regression:** same frost morning without override →
  `FROST_RISK`, batch still listed and plantable next warm day; direct-seed
  override planting with seeded failure roll → population not full.

## F102-02 — Medium: bound-then-cancelled planting loses the batch

- **Evidence (source-verified):** `plant_transplants` consumes the batch at
  binding (`transplants.ts:346-349` removal) after the order is active/
  reserved (`crop-animal-expansion.ts:941-949`). Later scheduler cancellation
  clears field markers (`scheduler/index.ts:150`, `carry-over.ts:769`) but no
  path restores the removed batch row, so prepaid cells vanish although the
  field was never planted — against lat.md's preserve-on-failure framing
  (`crops.md:73` covers unbound attempts; this is bound-then-abandoned).
- **Exact fix:** stamp the batch snapshot (`batchId`, `cells`, `healthPct`,
  nursery `fieldId`, ready window) into the planting work order's effectData
  in `createPlantingWorkOrder` (transplant branch,
  `registry-work-order-planting.ts:1457-1476`); in the scheduler cancel /
  weather-cancel / settlement-failure paths that already call
  `clearTransplantFieldMarkers`, re-insert the snapshot into
  `extendedSystems.transplants.batches` (no new ledger charge) when the order
  never reached `applyPlantCompletion`.
- **Proposed positive regression:** bind planting → cancel work order before
  completion → batch reappears with same id/health, markers cleared,
  re-plant succeeds, cash charged once (at raise only).
- **Proposed negative regression:** complete the planting, then attempt
  cancel/restore → batch is **not** restored (no double population); markers
  already spent by completion.

## F102-03 — Low: greenhouse status strips alert enabling tools

- **Evidence (source-verified):** `transplantAlerts` produces
  `requires`/`enablingTool` (`transplants.ts:436-449`); observation keeps them
  (`observe-views.ts:4070-4084`), but `manage_greenhouse action=status` maps
  alerts to `{id,message,severity}` only (`greenhouse.ts:240-244`).
- **Exact fix:** include `requires` and `enablingTool` in the map at
  `greenhouse.ts:240-244`.
- **Proposed positive regression:** ready batch → status alert carries
  `enablingTool:'plant_transplants'`.
- **Proposed negative regression:** expired batch → alert enabling tool is
  `raise_transplants`, and `useTransplantBatch` still returns
  `TRANSPLANT_EXPIRED` non-destructively.

## F102-04 — Low: weather factor ignores crop year (day-of-year only)

- **Evidence (source-verified):** `transplantWeatherFactor(seed, day)` calls
  `dailyWeather(seed, day)` with no `yearIndex` (`transplants.ts:277-278`), so
  year-2 same-day planting repeats year-1 weather in every transplant
  readout, unlike year-indexed weather streams used elsewhere
  (`weatherForRunDay`). Impact bounded by the ≤2.5% bonus today; becomes
  material if F102-01(3) lands.
- **Exact fix:** add `yearIndex` parameter (call site `useTransplantBatch`
  has `clock`, `:285-290`) and use the year-indexed daily-weather entry point
  consistent with `weatherForRunDay`.
- **Proposed positive regression:** same day, years 0 and 1, seed fixed →
  factors from distinct year streams (assert via the underlying weather rows).
- **Proposed negative regression:** missing/unknown seed still falls back to
  the documented default seed behaviour, no throw.

## S-01 — Low (shared): prompt §1 design-map files do not exist

`lat.md/agent-readiness.md`, `remediation-state.md`, `plan-prompts.md`,
`code-quality-improvements.md`, `navigation.md` are absent from `lat.md/`
(directory listing). Fix belongs to the prompt template, out of scope here.
