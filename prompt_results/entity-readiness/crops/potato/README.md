# potato — FarmBench individual-entity readiness audit (re-run)

Entity: `potato` ("Potatoes"). Prompt: `prompts/plan-prompt/crops-12-potato.md`.
This is a **source-verified re-audit of the current tree**; the files that were in
this folder before the re-run are treated only as historical leads (see
`verification.md` and the "Resolved since prior audit" subsection of
`findings-and-fixes.md`).

## Persona / evidence record

| Field | Value |
|---|---|
| Seed | `3` (fixed; a published committed reference seed, chosen so no claim rests on seed 1) |
| Ruleset | `realism_v1` (the only published ruleset id, `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `buildStartingState` / `standard` opening strip zones, 1 m grid + zones enabled |
| Horizon | 365 crop-year days / 1,460 ticks, four phases/day |
| Runtime probe | **not performed** — no dispatcher probe, no live provider, no tests (operator forbids tests and no probe authorization was given) |
| Evidence classes | `source-verified` (current code read), `committed-artifact` (current catalog/reference JSON), `historical` (prior report), `runtime-probed` (none) |

All stage verdicts are derived from current source. Source arithmetic can establish
a defect or an impossibility; it cannot prove that a runtime path succeeds. Where
the distinction matters, a stage is marked **not runtime-probed**.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The potato identity, soil/rotation,
  N/uptake, GDD/phenology, blight pressure, harvest grading, storability decay,
  cellar conditions, contract gate and NAV persistence are live in current source.
  Two material defects remain: (1) the sale refusals the contract gate emits use
  result codes that are **not registered** at the tool boundary, so a normal
  "sell an uncontracted potato lot" call is converted into a `HARNESS_ERROR`
  (Critical); (2) the published potato outlet refusal matrix (`sample` = refuse at
  `processor`) is advisory-only and no settlement gate refuses a sample-grade
  potato lot (High).
- **Economic viability: Not verifiable.** No fixed-seed potato economics lane or
  dispatcher run was executed. The 550 cwt/ac × 1,200¢/cwt catalog reference is a
  paper gross, not realized revenue.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | partially functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil: best and worst ground | fully functional | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3 | Nutrition: good and bad | fully functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate: good and bad | partially functional | [stage-04-weather-climate.md](stage-04-weather-climate.md) |
| 5 | Management practices: best and worst | partially functional | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar: right / early / late | fully functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) |
| 8 | Harvest timing | fully functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and quality grading | fully functional | [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md) |
| 10 | Sale economics by quality grade | partially functional | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Storage: ideal conditions, rot, spoilage→price | partially functional | [stage-11-storage.md](stage-11-storage.md) |
| 12 | Unsellable and failed output | **not functional** | [stage-12-unsellable-output.md](stage-12-unsellable-output.md) |
| 13 | Profit, invariants and repeatability | not verifiable | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

[stages.md](stages.md) is a one-page summary; [findings-and-fixes.md](findings-and-fixes.md)
carries every finding with exact file/symbol fixes and regression scenarios;
[verification.md](verification.md) records what was read and what was deliberately
not run.

## Findings at a glance

1 Critical · 1 High · 4 Medium · 2 Low — see [findings-and-fixes.md](findings-and-fixes.md).

- **POT-C1 (Critical)** — sale-refusal codes (`NO_CONTRACT`, `UNSELLABLE_CROP`,
  `CROP_QUALITY_REFUSED`, `NON_BUSHEL_LOT`) emitted by
  `src/farmbench/engine/market-sale-paths.ts` are absent from
  `src/farmbench/tools/tool-codes.ts`; the dispatcher turns the uncontracted-potato
  sale into `HARNESS_ERROR`.
- **POT-H1 (High)** — `sample`-grade potato lots are not refused at any outlet;
  the published `POTATO_GRADE_OUTLET_ROWS` matrix is `advisoryOnly: true`.
- **POT-M1/M2/M3/M4 (Medium)** — no temporal cure clock; planter scope only
  rejects scoped-but-wrong planters (unrestricted planters still accepted);
  harvest-side "spot fallback" message/enabling hint contradicts the hard sale
  gate; PVY/blackleg are advisory-only provisional profiles with no priced window.
- **POT-L1/L2 (Low)** — `pollination_dependent` caveat in the prompt is untrue of
  the current row/bee authority; `SPECIALTY_CROP_IDS` / `row_crop` are disclosure
  flags rather than settlement prerequisites.
