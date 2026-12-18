# Verification — alfalfa entity readiness audit

## Read (source-first)

- Prompt: `prompts/plan-prompt/crops-14-alfalfa.md` (full).
- Design docs: all non-test Markdown directly under `lat.md/` (emphasized set:
  `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
  plus catalog/loaders, state-model, invariants, scoring); root `README.md`
  and `CHANGELOG.md`. Excluded `lat.md/tests/**` and `lat.md/.cache/**`;
  did not read `plans/` or `deferred/` for status.
- Source: the full trace from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants, following every
  named helper in prompt section 4 and searching for callers of each.

## Configuration / persona

- seed `1` (declared, not executed), ruleset `realism_v1` (single realism mode,
  zones + grid on via `SPATIAL_DEFAULTS`), opening `standard`, horizon 365 days.

## Not done

- No tests or test commands (`bun test`, check chain, CI) — operator forbids.
- No live model/provider call.
- No fixed-seed dispatcher probe — runtime behaviour explicitly **not
  re-probed**; no `runtime-probed` claims appear in this report.
- No source, test, catalog, config or `lat.md/` file was modified.

## Evidence classes used

- **source-verified** — current source or current non-test design doc.
- **committed-artifact** — committed catalog JSON / catalog README / docs.
- **source-derived (analytic)** — arithmetic from published constants proving
  an impossibility (e.g. four cuts needing ~3,800 °C-days in one horizon).
- **historical** — prior report in the target folder, treated only as a lead.

## Cross-checks performed

- `alfalfa` present in `CROP_IDS` and `SPECIALTY_CROP_IDS`; per-cut GDD, null N
  fields, 17.5 lb/ac and 0.5 stand fraction verified in `alfalfa.json` and
  `seed-populations.ts`.
- Catalog hay profile bands: 20–30 % harvest, 14–16 % ideal, 15–18 % safe,
  22 % severe (`grain-handling.json`).
- `PLANTING_SLOPES.alfalfa` optimal day 237, 5 °C gate, gentle early/late
  slopes; `FINAL_PLANTING_DAYS.alfalfa = 250`; `FINAL_PLANTING_VOID_FACTOR = 0.7`;
  `CONTRACT_FALLBACK_FACTOR = 0.8`; alfalfa in `CONTRACT_DISCOUNTED_CROPS`.
- `waterStressFactor` remains advisory with no production caller (documented in
  `crops.md`); live ET path is `WATER_STRESS_KY`/`etDeficitYieldFactor`. Not a
  defect; noted so the prompt-named symbol is not mistaken for a live gate.
- `advanceStandDayWithClimate` (prompt-named) is test-only; live per-day stand
  authority is `advanceCropStandTick`, consistent with the prompt's notes.
- GDD °F convention: `GDD_FAHRENHEIT_PER_CELSIUS_DAY = 1.8`, no ±32 offset
  (`core/units.ts`).
- `GRADE_DISCOUNTS`: US No. 1 = 0, US No. 2 = 0.02, sample = 0.15,
  `high moisture` = 0.12 (`grade-discounts.ts`).
- Registry uniqueness asserted at construction (`TOOL_BY_NAME` throws on a
  duplicate); `get_field_status` (1.5) and `get_crop_guide` (7.5) are observe
  domain, phase `'*'`, provider-visible.
- Alfalfa-specific field status publishes `standAgeYears`, `standAgeFactor`,
  `expectedCutsPerYear`, `cutIndex`, `forageStage`.
- `assertStateInvariants` runs after every tick and on persisted reads
  (`tick.ts#runTick`); hay combustion loss posts a balanced ledger entry.
- No runtime evidence used to claim sale/dispatcher success; any such claim is
  explicitly excluded.

## Result

Overall **Partially functional**; technical support partially functional,
economic viability not verifiable. Eight findings: 1 Critical, 1 High, 4
Medium, 2 Low. See [findings-and-fixes.md](findings-and-fixes.md).
