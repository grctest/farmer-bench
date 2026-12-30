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
