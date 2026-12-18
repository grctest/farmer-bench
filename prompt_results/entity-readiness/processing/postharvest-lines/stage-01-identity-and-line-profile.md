# Stage 1 — Identity and line profile

**Verdict: Pass** (with Low PH-A7 note). All rows `[source-verified]` unless marked `[committed-artifact]`.

The four produce lines and the sibling `flower_grading` bench are published in `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`:46-102`) with line-specific capital, throughput, labour, energy, premium and trim:

| id | capital¢ | capacity kg/day | labour min/kg | energy¢/kg | premium % | trim % | grade |
|---|---|---|---|---|---|---|---|
| `wash_pack` | 1,200,000 | 4,000 | 0.8 | 1 | 18 | 3 | A |
| `hydro_cooler` | 900,000 | 6,000 | 0.3 | 2 | 12 | 1 | A |
| `forced_air_cooler` | 700,000 | 5,000 | 0.25 | 3 | 10 | 1 | A |
| `grader_sizer` | 500,000 | 8,000 | 0.4 | 1 | 22 | 4 | A |
| `flower_grading` | 350,000 | 300 | 12 | 2 | 15 | 0 | florist_a |

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed — exactly one entry per id, published profile | Pass | `POSTHARVEST_LINES` `:46-102`; `PostharvestLineId` `:105` | source-verified |
| Reachable — id validated before build | Pass | `#isPostharvestLineId` `:342-344` using `Object.hasOwn` | source-verified |
| Effective — record cap is **8**, not the value-added 6 | Pass | `#MAX_POSTHARVEST_LINES = 8` `:177`; consumed at `:378` and `invariants-extra.ts:152-154` | source-verified |
| Effective — 7-day *processing window*, distinct from 7-day *shelf life* | Pass | `#POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` `:184` (filters `pruneProcessedDays` `:305-332`); `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` `:199` (stamped on lots `:658`) | source-verified |
| Effective — third bound: 3 retained day keys | Pass | `#POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` `:191`; invariant `dayKeys.length > 3` `invariants-extra.ts:155-163` | source-verified |
| Observable — line state exposed to agent | Pass | `get_postharvest_status` `tools/registry/crop-animal-expansion.ts:137-198`; `buildObservation` `postharvestView` `observe-views.ts:5842-5898`, `observe.ts:4676` | source-verified |
| Repeatable — cap reachable via public tools | **Partial** | per-kind `ALREADY_INSTALLED` `:375-377` + 5 kinds ⇒ max 5 < 8 (**PH-A7**) | source-verified |
| Design intent | Pass | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (`:106-113`) | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `build_postharvest_line` (order 141, domain `field_work`, phase `M/A/E`, schema keys `[action, kind, lineKind]`), `process_harvest_lot` (order 142, `field_work`, `M/A/E`, keys `[action, lineId, lotId]`), `get_postharvest_status` (order 143, `field_work`, phase `*`, keys `[action]`) — all in `cropAnimalExpansionToolEntries` `:71-199`; schema keys from `src/farmbench/tools/input-schema-fallbacks.json` `tools` map. Provider-visible: `tools/registry.ts#availableToolsForState` `:1054-1088` (no hidden prerequisite for these three) and `providers/prompt.ts#EXPANSION_TOOL_NAMES:236-240`.
- **Registration & availability predicate:** exactly one entry per name repo-wide (grep of `name: '…'`); no alias/shadow registration for postharvest names; `isPostharvestLineId` `:342` is the only kind validator.
- **Handler:** as above; `build`/`process` read only their declared keys; `status` reads state/clock.
- **Engine mutation:** none at this stage (identity is a published profile + state shape).
- **Scheduler/Night caller:** none at this stage; `advancePostharvestNight` is wired separately (stage 4).
- **Persisted state & invariants:** `PostharvestState { lines, processedKg? }` `:138-143`, module augmentation `:334-339`; `invariants-extra.ts:149-169` caps lines at 8, day keys at 3, and validates `conditionPct`.
- **Observation / alert:** `get_postharvest_status` publishes `profiles: POSTHARVEST_LINES`, `capacityRemainingKgByLine`, and graded-lot age/shelf-life/spoiled/enabling tool (`:153-195`); observation view publishes `lineCount`, `maxLines: 8`, `processedKgToday`, per-line capacity (`:5844-5868`).
- **Ledger / NAV settlement:** n/a for identity; capital posting is stage 2.
- **Exact source symbol:** `postharvest.ts#POSTHARVEST_LINES`, `#MAX_POSTHARVEST_LINES`, `#POSTHARVEST_PROCESSING_WINDOW_DAYS`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `#isPostharvestLineId`.
- **Evidence class:** source-verified (design cross-reference committed-artifact).

**PH-A7 (Low):** the eight-line cap is structurally unreachable because a repeat kind is refused and only five kinds exist. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a7-low--the-eight-line-record-cap-is-structurally-unreachable).
