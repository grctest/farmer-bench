# Findings and fixes

Re-derived from the current tree on **2026-12-28** for `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`.

Audit context: seed 1 (declared), standard ruleset, standard opening (`F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. All findings are `source-verified`; no runtime probe was run. Prior/earlier findings are not used as status.

## Summary

| Id | Severity | Finding | Status |
|---|---|---|---|
| F-01 | High | Bearing ages (apple 4, grape/peach 3, cherry 5) exceed the 1-year scored horizon; non-strawberry blocks can never harvest in a run | Open (deliberate long-payback design; previous id F17-01) |
| F-02 | High | Standard opening cannot fund any 40-acre block: cheapest 22,080,000c vs 15,000,000c cash+line; saving requires fire-selling the fleet | Open |
| F-03 | Medium | `daysPastWindow` reports hundreds of days "late" before a care window opens, inflating alert severity/message | Open |
| F-04 | Medium | `recordBlockDiseasePressure` and `recordBlockSkippedYear` have no live caller; block disease pressure and skipped markers are dead seams despite `lat.md` claims | Open |
| F-05 | Medium | `get_perennial_profiles.yearsToBearing` (= `bearingAgeYears`) disagrees with `get_perennial_status`/`perennialBlockView` (`bearingAgeYears − ageYears`) | Open |
| F-06 | Medium | `thin_perennial_fruit` at the default target crop load is a paid, zero-effect action; the thin-due alert still drives it | Open |
| F-07 | Low | `perennialCapacityGate` returns `enablingTool: 'end_day'` for `OWNER_HOURS_EXCEEDED`; `end_day` is rejected outside reflection | Open |
| F-08 | Low | `harvest_perennial_block` echoes `ignoredArgs: ['override','frost_override']` that its closed schema rejects with `VALIDATION_ERROR` | Open |
| F-09 | Low | `record_block_yield` description still says invalid scores are "ignored" (now `PRECONDITION_FAILED`, fixed); `get_perennial_status.costVsRealizableValue` is actually realizable − salvage | Open |
| F-10 | Low | `bearsWithinHorizon` uses `yearsToBearing <= horizonYears` (off by one; latent for a 2-year profile) | Open |
| F-11 | Low | Prompt/doc drift: 9 block tools are registered (prompt says "eight"; `crops.md` lists 7) | Open |
| F-12 | Low | `src/farmbench/engine/state/nav.ts#detailedNavSync` has no caller in `src/` | Open |

Resolved since the earlier pass (re-verified in source):
- **F17-02 (advisory yield history)** — `record_block_yield` now rejects a non-finite or out-of-[0,1] `yieldScore` with `PRECONDITION_FAILED`, and handler records are `advisory: true`, excluded from `perennialBlockFactor`'s biennial mean (`engine/perennial-blocks.ts:647,1500`; `tools/registry/perennial-blocks.ts:471`).

## Finding detail

### F-01 (High) — non-strawberry bearing ages exceed the 365-day horizon

- **Evidence**: `PERENNIAL_PROFILES` bearing ages 4/3/3/5 (`engine/perennial-blocks.ts:112‑206`); `harvestBlock` gate `age < profile.bearingAgeYears` where `age = yearIndex − establishedYearIndex + 1` (`:980`). Opening year is 0 (`clock.ts:81`); `PERENNIAL_RUN_HORIZON_YEARS = 1` (`:98`). Arithmetic: first bearing year index = bearingAge − 1 = 3/2/2/4 → days 731+/366+/366+/1096+.
- **Consequence**: a block farmer choosing apple/grape/peach/cherry spends 22–88M c and can only remove the block at ~94% salvage; no harvest occurs.
- **Fix**: not a code fix by instruction (horizon change out of scope). Product decision: either publish (and accept) a one-season loss path, or add a shorter in-horizon bearing profile like strawberry. Exact source change if approved: add a `bearingAgeYears: 1` profile in `PERENNIAL_PROFILES` (or lower an existing one) and regenerate `get_perennial_profiles`, `get_perennial_status`, `perennialPaybackAlerts`, and the reference artifacts.
- **Regression**: positive — a 365-day fixed-seed probe on a bearing-age-1 block harvests and sells inside the horizon; negative — a 40-acre apple block on day 365 cannot return a fruit lot (assert `NOT_BEARING`).

### F-02 (High) — standard opening cannot fund the cheapest block

- **Evidence**: `STARTING_CASH_CENTS = 10_000_000`, `OPERATING_LINE_CENTS = 5_000_000` (`engine/scenario.ts:80‑81`); one 40-acre field (`:702`); cheapest profile strawberry 600,000c/ac (`PERENNIAL_PROFILES`), cheapest training `spur_pruned` cost factor 0.92 (`TRAINING_SYSTEM_FACTORS`) → 22,080,000c. `establishBlock` compares `state.finance.cashCents < costCents` (`:435`).
- **Consequence**: `establish_perennial_block` returns `INSUFFICIENT_FUNDS` on the standard opening for every crop; the only route is selling the opening fleet (catalog resale anchors 17,800,000c; `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, `engine/machinery.ts:1974`).
- **Fix**: either price the smallest profile below the opening liquidity (e.g. a per-acre block-sized establishment action or a smaller parcel) or grant a starting operating line large enough for the cheapest block; alternatively publish an explicit `noAffordableBlock` fence in `get_perennial_profiles`/`get_perennial_status` comparing `perennialBlockValueCents` with `cash + operating line`. Exact symbol: `perennialBlockValueCents` + a new affordability read in `perennialBlockView` and `get_perennial_profiles`.
- **Regression**: positive — a fresh standard opening establishes `strawberry` on `F-001` using cash+line; negative — a standard opening with cash+line below the block cost returns `INSUFFICIENT_FUNDS` and leaves cash unchanged.

### F-03 (Medium) — `daysPastWindow` reports days-late before a window opens

- **Evidence**: `daysPastWindow` (`engine/perennial-blocks.ts:1845`): for `start <= end`, `day < start` returns `365 − end + day`; for wrap windows, `day > end && day < start` returns `day − end`. Called by `perennialBlockAlerts` (`:1913,1929`). Example: strawberry thin window 90–150 on day 2 → `late = 217`, message `needs fruit thinning ... ; 217 day(s) late`, severity medium; apple prune window 350–70 on day 340 → `late = 270`, severity high.
- **Fix**: in `perennialBlockAlerts`, only compute late when the window has actually closed in the current season (`inWindow` false and season stamp not current) and clamp a wrapped pre-start window to 0; better, derive from `perennialBlockView` (`pruneDue`/`thinDue` plus `nextOpenDay`) so the alert cannot contradict the view.
- **Regression**: positive — on day 2 `perennialBlockAlerts` contains the thin alert with no `day(s) late` text and severity low; negative — on day 170 (after strawberry thin window) the alert reports `20 day(s) late` and severity medium.

### F-04 (Medium) — dead disease and skipped-year writers

- **Evidence**: `recordBlockDiseasePressure` (`engine/perennial-blocks.ts:789`) and `recordBlockSkippedYear` (`:853`) have zero callers in `src/` (`rg`), yet `lat.md/crops.md` says "recordBlockDiseasePressure persists block disease pressure" and "skipped years persist via recordBlockSkippedYear". `perennialBlockFactor` and `perennial:disease` alert read the fields; only establishment successor pressure writes `diseasePressurePct`.
- **Fix**: wire the two writers into an engine owner (e.g. `agronomy.ts` night pass for disease pressure, `harvestBlock` backfill to use `recordBlockSkippedYear`), or delete the dead helpers and align `lat.md`.
- **Regression**: positive — a seeded wet season raises `diseasePressurePct`, lowers `perennialBlockFactor` and fires `perennial:disease`; negative — a clean block keeps `diseasePressurePct` undefined/0 and the factor exactly neutral.

### F-05 (Medium) — profile `yearsToBearing` off by one

- **Evidence**: `get_perennial_profiles` returns `yearsToBearing: profile.bearingAgeYears` (`tools/registry/perennial-blocks.ts:619`); `get_perennial_status` (`:659`) and `perennialBlockView` (`:1607`) return `max(0, bearingAgeYears − ageYears)` — at establishment day 1, strawberry is 0 and apple is 3, not 1 and 4.
- **Fix**: label the profile field `bearingAgeYears` and publish `yearsToBearingAtEstablishment = bearingAgeYears − 1` (consistent with `age = 1` in year 0), or drop the duplicate field from the profile read.
- **Regression**: positive — after establishing a strawberry block on day 1, `get_perennial_profiles.yearsToBearing` equals `get_perennial_status.blocks[0].yearsToBearing` (0); negative — establishing an apple block returns 3 remaining years in both reads.

### F-06 (Medium) — thin at the target load is a zero-effect paid action

- **Evidence**: `establishBlock` initializes `cropLoadPct: profile.targetCropLoadPct` (`engine/perennial-blocks.ts:453`); `perennialBlockFactor` only penalizes `load > target` (`:1484`); `thinFruit` charges `acres × thinCostCentsPerAcre` for a value that changes nothing if set at target. `perennial:thin` alert fires while `lastThinYearIndex !== yearIndex`.
- **Fix**: either require thinning to be withheld from the alert when `cropLoadPct <= target`, or have an unthinned season suffer a load penalty (e.g. default over-crop) so the paid action has an effect. Exact symbols: `perennialBlockAlerts` (thin-due predicate) and `perennialBlockFactor` (load effect).
- **Regression**: positive — a block left unthinned in a bearing year shows the load penalty and thinning restores the factor; negative — a thin at the target load costs cash but `perennialBlockFactor` is unchanged.

### F-07 (Low) — owner-hours rejection names the wrong enabling tool

- **Evidence**: `perennialCapacityGate` (`tools/registry/perennial-blocks.ts:54`) returns `enablingTool: 'end_day'`, but `invokeTool` rejects `end_day` outside reflection with `NOT_IN_REFLECTION` and `enablingTool: 'advance_one_day'` (`runner/dispatcher.ts:1467`).
- **Fix**: set `enablingTool: 'advance_one_day'` (or `'end_phase'`) in `perennialCapacityGate`.
- **Regression**: positive — exhausting owner hours then calling a block tool returns `OWNER_HOURS_EXCEEDED` whose `enablingTool` resolves to a callable tool; negative — the returned tool is not `end_day`.

### F-08 (Low) — frost refusal advertises ignored args the schema rejects

- **Evidence**: `harvest_perennial_block` returns `ignoredArgs: ['override','frost_override']` (`tools/registry/perennial-blocks.ts:404`), but its hand schema (`:375`) has `additionalProperties: false` and does not declare those keys, so `validateToolArgs` rejects them first.
- **Fix**: remove the `ignoredArgs` field from the frost refusal (or declare the keys as audited ignored keys).
- **Regression**: positive — harvesting in a frost forecast returns the same code and data with no ignored args; negative — a caller-supplied `frost_override` is a `VALIDATION_ERROR` in both paths.

### F-09 (Low) — description / field naming drift

- **Evidence**: `record_block_yield` description says "Duplicate-year and invalid scores are ignored" (`tools/registry/perennial-blocks.ts:474`) while the handler returns `PRECONDITION_FAILED` for invalid scores; `get_perennial_status.costVsRealizableValue` computes `realizable − salvage` (`:688`), not cost vs realizable.
- **Fix**: update the description and rename/relabel to `realizableMinusSalvageCents` (or compute `realizable − establishmentCost`).
- **Regression**: positive — a description/schema test asserts invalid score → `PRECONDITION_FAILED`; negative — the renamed field equals the documented formula.

### F-10 (Low) — latent `bearsWithinHorizon` off-by-one

- **Evidence**: `perennialBlockView` (`engine/perennial-blocks.ts:1609`) and `perennialPaybackAlerts` (`observe-alerts.ts:1351`) compute `yearsToBearing <= PERENNIAL_RUN_HORIZON_YEARS`. For a hypothetical bearingAge 2 profile, `yearsToBearing = 1` in year 0 → reports `true` while the first bearing year is year 1 (day 366+), outside a 365-day run.
- **Fix**: compare in absolute years: `establishedYearIndex + bearingAgeYears - 1 <= clock.yearIndex + horizonYears - 1` (or `yearsToBearing < horizonYears`).
- **Regression**: positive — a 2-year profile reports `bearsWithinHorizon: false` in year 0; negative — a 1-year profile reports `true`.

### F-11 (Low) — tool-count drift in docs

- **Evidence**: `perennialBlockToolEntries` registers 9 tools (`establish`, `prune`, `thin`, `harvest`, `sell_perennial_fruit`, `record_block_yield`, `remove`, `get_perennial_profiles`, `get_perennial_status`); the audit prompt says "eight", and `lat.md/crops.md:146` lists 7 (omits `sell_perennial_fruit` and `get_perennial_profiles`).
- **Fix**: update the 7-tool list in `lat.md/crops.md` and the prompt text to the 9 registered tools.
- **Regression**: positive — a registry-inventory test counts 9 entries for this group; negative — no test asserts 7/8.

### F-12 (Low) — unused `detailedNavSync`

- **Evidence**: `engine/state/nav.ts#detailedNavSync` (line 95) is exported and has no caller in `src/` (the detailed breakdown goes through `computeDetailedNav` in scoring.ts). It is not used by any block path; it is an unused wrapper.
- **Fix**: either call it from the NAV breakdown surface or delete it.
- **Regression**: positive — a caller (e.g. the `get_nav_breakdown` read) resolves; negative — an unused-export lint check would flag it.

## Not-findings (checked and cleared)

- One registration per block tool (no duplicates, no placeholders) — `TOOL_REGISTRY` throws on duplicates and `isAgentAdmitted` excludes placeholders.
- Dispatcher boundary: `validateToolArgs` rejects unknown keys; per-tool `unsupportedArgs` policy covers all declared keys; aliases in `TOOL_ARG_KEYS_BY_NAME`/`REQUIRED_TOOL_ARGS` match handler reads.
- `plant_field` refuses a block-occupied field with an actionable `enablingTool`.
- `remove_perennial_block` respects liens (`lienSaleGuard`) and the same-year harvest charge, and the structure leaves NAV with the block.
- `sell_perennial_fruit` settles only at the lot's recorded book value, refuses refused grades, consumes the lot and respects liens; no caller price is read.
- `perennialStandValueCents` is not a duplicate NAV path for blocks (it serves `CropStand.valuation.kind === 'perennial'`, e.g. alfalfa); block NAV lives in `structures` only.
- `assertExpansionState` bounds block fields (`cropId`, `trainingSystem`, day 1..365, crop load 0..100, ≤4 yields, scores 0..1).

---

## Implementation status (2026-12-31)

All findings re-checked and remediated on the current tree. Original audit evidence above is preserved unchanged.

| Finding | Severity | Status | Files and symbols changed | Tests / evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`perennialBearsWithinHorizon`; `perennialBlockView`; profile disclosure via `get_perennial_profiles`); `src/farmbench/tools/registry/perennial-blocks.ts` (`firstHarvestYearIndex`, `firstHarvestDay`, `bearsWithinHorizon`); `runConfig.runHorizonDays` already wired through `perennialRunHorizonYears` | `tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` `F-01` (default 365-day apple `NOT_BEARING`, 4-year `runHorizonDays` harvests apple; strawberry harvests on day 2) | Default 365-day horizon still cannot reach apple/grape/peach/cherry bearing (deliberate long-payback boundary, now disclosed with exact first harvest day); multi-year run config reaches bearing without accelerating profiles |
| F-02 | High | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`establishBlock` optional `acres`, `perennialBlockAcres`, `perennialBlockValueCents(acresOverride)`, prune/thin/harvest/status acreage); `src/farmbench/tools/registry/perennial-blocks.ts` (`establish_perennial_block` `acres` property, `get_perennial_profiles` `availableLiquidityCents`/`affordableAcresForLiquidity`/`noAffordableBlock`) | `tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` `F-02` (40-acre block still `INSUFFICIENT_FUNDS` with cash unchanged; 10-acre strawberry block establishes from opening cash for 5,520,000c; profile affordability fence) | A block may occupy part of a field; whole-field blocks remain unaffordable on the standard opening |
| F-03 | Medium | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`daysPastWindow`, new `blockLateDays`, thin alert severity) | v6 test `F-03` (day 2 strawberry thin alert has no "late" text and severity low; day 170 reports `20 day(s) late`, severity medium) | An impending window no longer opens as "late" or high severity; a block cannot be late for a window that closed before it was established |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`blockDiseasePressureDeltaForWeather`, `diseasePressureStampedField`, `recordBlockSkippedYear` via `boundedYieldHistory`, state-level `backfillSkippedYears`); `src/farmbench/engine/agronomy.ts` (night pass calls `diseasePressureStampedField`) | v6 test `F-04` (dry night no-op and neutral factor; humid wet night raises `diseasePressurePct`, fires `perennial:disease`, lowers `perennialBlockFactor`; apple harvest at year 4 backfills a skipped year 3) | A humid wet night now accrues persisted block disease; harvest backfill uses the single live skip writer |
| F-05 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_profiles` `yearsToBearing = bearingAgeYears - 1`, `yearsToBearingAtEstablishment`) | v6 test `F-05` (apple profile/status both 3 at establishment; strawberry both 0) | `yearsToBearing` in profiles now means remaining years at establishment, matching `get_perennial_status`/`perennialBlockView` |
| F-06 | Medium | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`UNTHINNED_CROP_LOAD_UPLIFT_PCT`, `perennialBlockFactor` unthinned/current-year load) | v6 test `F-06` (unthinned bearing season factor is lower than the same block thinned at target) | A crop year not thinned carries natural over-crop, so paid thinning has a real quality effect |
| F-07 | Low | **Implemented and verified** | `src/farmbench/tools/registry/perennial-blocks.ts` (`perennialCapacityGate` `enablingTool: 'advance_one_day'`) | v6 test `F-07`; updated `tests/unit/final-assets-perennial.test.ts` expectation | Owner-hour refusals now name the callable `advance_one_day` tool instead of reflection-only `end_day` |
| F-08 | Low | **Implemented and verified** | `src/farmbench/tools/registry/perennial-blocks.ts` (frost refusal payload; removed `ignoredArgs`) | v6 test `F-08` (frost refusal has no `ignoredArgs`; frost_override absent from closed schema) | Frost refusal no longer advertises arguments the closed schema rejects |
| F-09 | Low | **Implemented and verified** | `src/farmbench/tools/registry/perennial-blocks.ts` (`record_block_yield` description; `get_perennial_status` `realizableMinusSalvageCents` replacing mislabeled `costVsRealizableValue`) | v6 test `F-09`; updated `tests/unit/engine/enh-slice-14b.test.ts` | Status key renamed to the formula it actually computes; description states `PRECONDITION_FAILED` |
| F-10 | Low | **Implemented and verified** | `src/farmbench/engine/perennial-blocks.ts` (`perennialBearsWithinHorizon`); `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/tools/registry/perennial-blocks.ts` | v6 test `F-10` (2-year profile is not in a 1-year horizon; 1-year profile is; existing bearing-year flip test still passes) | Bearing horizon comparison now uses absolute bearing years instead of off-by-one remaining years |
| F-11 | Low | **Implemented and verified** | `lat.md/crops.md` (9-tool list); `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md` ("nine") | v6 test `F-11` (9 registry entries; docs include `sell_perennial_fruit` and `get_perennial_profiles`) | Documentation and prompt now match the 9 registered tools |
| F-12 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts` (`get_nav_breakdown` calls `detailedNavSync`) — caller already present on the current tree | v6 test `F-12` (`get_nav_breakdown.totalCents === detailedNavSync(state, state).total`) | None (was already wired; regression added) |

### Verification commands

- `bun test tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` — 12 pass, 0 fail.
- `bun test tests/unit/final-assets-perennial.test.ts` — 8 pass, 0 fail (updated F-07 expectation and day-2 harvest clock).
- `bun test tests/unit/engine/perennial-blocks.test.ts` — 14 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-14b.test.ts` — 12 pass, 0 fail.
- `bun test tests/perennial-provisional.test.ts` — 6 pass, 0 fail (day-200 clock to avoid frost and same-day gate).
- `bun test tests/unit/asset-fixes-perennial.test.ts tests/unit/tools/perennial-block-schemas.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/backlog-r9-agent1.test.ts tests/unit/backlog-r50-agent1.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/engine/enh-perennial-block-sale.test.ts` — 6 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-14.test.ts` — 7 pass, 1 pre-existing unrelated failure (`pasture rejection names the registered repair tool`).
- `bun test tests/unit/engine/enh-wave-a-basis-bearing.test.ts` — P-02-6 perennial bearing gate 2 pass; other pre-existing unrelated failures remain.
- `bunx biome check` on all touched files — 0 errors; only pre-existing warnings in untouched regions.
- `lat check` — no errors for touched perennial docs; the repo-wide check still reports pre-existing errors elsewhere.

### Documentation

- `lat.md/crops.md` — 9-tool list, partial-block `acres`, affordability fence, unthinned crop-load uplift, live disease weather stamp and skipped-year writer.
- `lat.md/tests/unit.md` — new `agent-readiness-v6-perennial-orchard-farmer` section.
