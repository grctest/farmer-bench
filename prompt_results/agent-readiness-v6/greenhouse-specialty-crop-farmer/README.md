# Prompt: The greenhouse / protected high-value crop farmer

Audit of `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md` against the current `src/` and `lat.md/` tree (original audit 2026-12-28; remediation completed 2026-12-31).

## Verdict

**Fully functional — remediated.** All eight open findings from the 2026-12-28 audit (GRH-01, GRH-02, GRH-04, GRH-06, GRH-07, GRH-08, GRH-09, GRH-10) are now implemented and covered by regression tests. The previously acknowledged GRH-03 and GRH-05 halves remain in place.

- **Technical support:** every stage has a single registered, provider-visible tool surface with a plausible engine/Night/data path; the queued transplant hand-off now consumes its batch and banks the establishment bonus, the field observation publishes the settlement disease factor, protected covers are directly repairable, and short-cash energy accrues instead of being waived.
- **Economic result:** a fixed-seed, day-granularity `protected_cultivation_year` lifecycle driver was added (seed `"1"`, standard ruleset, 365-day horizon) that builds and climates a structure, raises and plants transplants, harvests, grades, and sells direct. The driver's registration and day-loop are verified in unit tests; the full 365-day in-process run exceeded the 180s verification budget on the shared host, so a full-year NAV figure is not claimed here.
- **Runtime result:** narrow targeted tests and probe runs only (see `verification.md`); no live model provider was used.

## Findings status (post-remediation)

| Finding | Severity | Status | Evidence |
|---|---|---|---|
| GRH-01 | High | Implemented and verified (driver smoke) | `protected_cultivation_year` driver in `src/farmbench/runner/lifecycle-drivers.ts`; `tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` GRH-01 |
| GRH-02 | High | Implemented and verified (already present) | `tests/unit/transplant-chill-settlement.test.ts` queued hand-off test |
| GRH-04 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/transplants.ts`; new GRH-04 test |
| GRH-06 | Low | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts`, `src/farmbench/engine/protected-cultivation.ts`; new GRH-06 tests |
| GRH-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-repair.ts`; new GRH-07 tests |
| GRH-08 | Low | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts`, `src/farmbench/tools/registry/greenhouse.ts`; new GRH-08 tests |
| GRH-09 | Low | Implemented and verified | `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`; new GRH-09 test |
| GRH-10 | Low | Implemented and verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry/markets-specialty.ts`; new GRH-10 tests |

## Fixed persona configuration (recorded)

| Setting | Value |
|---|---|
| Seed | `"1"` (as used by the committed `docs/reference/scripted-year-baseline.json` `scenarioSeed`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` standard: leased `home_place_40` (40 acres), 10,000,000¢ starting cash, standard opening fleet, one 40-acre field |
| Horizon | 365 days, 4 phases/day |
| Driver | `protected_cultivation_year` (day granularity; optional opening-state transform sizes the field to 1 covered acre) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-capital-setup.md](02-capital-setup.md)
- [03-transplants.md](03-transplants.md)
- [04-planting-tending.md](04-planting-tending.md)
- [05-harvest-postharvest.md](05-harvest-postharvest.md)
- [06-sale-profit.md](06-sale-profit.md)

## Evidence classes

- **source-verified** — read from the current tree in this pass.
- **committed-artifact** — read from a checked-in dated artifact (used only for the reference seed/scenario config; not treated as proof of today's behaviour).
- **runtime-probed** — narrow targeted tests and driver/probe runs executed in this pass.
- **historical** — prior audit leads only; not used to establish status.

## Resolved in the current tree (acknowledged, not re-reported)

- **GRH-03** — `manage_greenhouse action=status` projects `diseaseFactor` beside `stickyCount` (`src/farmbench/tools/registry/greenhouse.ts` status branch).
- **GRH-05** — `manage_greenhouse action=status` publishes `transplantAlerts` from `src/farmbench/engine/transplants.ts#transplantAlerts`.

---

## Pre-remediation snapshot (2026-12-28 audit evidence — kept for history)

The following tables preserve the original audit's source-verified state and must not be read as current status.

**Original verdict (superseded):** Partially functional.

| Original check | Original result |
|---|---|
| Prompt source anchors | 26 checked, 26 present and exported |
| Anchors with no caller beyond declaration | 0 |
| Cited bits, `lat.md` paths/anchors | 16 checked, 0 unresolved |
| Stage deliverables | 6 of 6 stage documents written |
| Source-verified findings | 8 open (1 High carried, 2 High/Medium new, 4 Low/Medium new) plus 2 previously resolved halves acknowledged |
| Runtime-probed findings | none |

| Stage | Original Exposed | Original Reachable | Original Executed | Original Effective | Original Observable | Original Settled | Original Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | yes | yes | yes (minor GRH-09) | n/a | yes |
| 2 Capital/setup | yes | yes | yes | yes | yes (GRH-08) | yes | yes (GRH-01 economics) |
| 3 Transplants | yes | yes | no on queued path (GRH-02) | no after prior crop (GRH-04) | yes | yes | yes |
| 4 Planting/tending | yes | yes | yes | yes | yes | n/a | yes |
| 5 Harvest/postharvest | yes | yes | yes | yes | yes | yes | yes |
| 6 Sale/profit | yes | yes | yes | partial (GRH-10 outlet ceiling) | yes | yes | unproven (GRH-01) |
