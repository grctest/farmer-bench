# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with seed-1 dispatcher probes in `probes/`.

## Evidence classes used

| Class | Meaning | Where |
|---|---|---|
| `runtime-probed` | executed through `createRun({ seed: "1" })` and `invokeTool` from `src/farmbench/runner/dispatcher.ts` | `probes/*.seed1.ts` → `probes/*.seed1.out` |
| `source-verified` | file + symbol + line checked in the current tree, with live-caller chain | citations in each stage doc |

No live model provider was called. No file under `src/`, `tests/`, catalogs, config or `lat.md/` was modified.

## Probes run

All probes used `seed = "1"` and the public tool surface (`createSession` / `invokeTool`).

| File | Demonstrates |
|---|---|
| `probes/probe-01-tool-exposure.seed1.ts/.out` | `get_observation` (`phase: '*'`) and `husbandry_task` (`phase: 'M/A/E'`) are registered, provider-visible, schema-exported, morning-admitted and callable; `readiness` carries `crew` + `herdCare` |
| `probes/probe-02-care-status-and-observation.seed1.ts/.out` | `careStatus` reasons reach the readiness row; a 5-reason herd collapses to one `dueDay` (15) + one `lastDone` (inspection) |
| `probes/probe-03-reason-to-task.seed1.ts/.out` | `pen_cleaning_due` / `inspection` fail `VALIDATION_ERROR` as `task`; `feed`/`water`/`bedding`/`pen_cleaning`/`inspect` succeed; the row clears after resolution |
| `probes/probe-04-short-season-loop.seed1.ts/.out` | 10 seeded days of readiness-driven chores: 16 attempts, 15 OK, one `PRECONDITION_FAILED` duplicate; health 100 → 19.92; cash 10,000,000 → 9,846,168 cents |
| `probes/probe-05-readiness-says-fed-but-starving.seed1.ts/.out` | a successful readiness `feed` (reserve 0 → 6.6 kg) is fully consumed by one night (reserve 0, health 100 → 82) and readiness stays silent about the shortfall |
| `probes/probe-06-blocked-capability.seed1.ts/.out` | with `water_system` removed, the readiness row still says `water_reserve_empty` + `enablingTool: husbandry_task` and has no `blockedCapabilities`/`alternatives`; the alternative only appears in the error |
| `probes/probe-07-crew-readiness.seed1.ts/.out` | `readiness.crew` after hiring `W-1` lists worker fields only (`dutyCount`, `standingDuties`), no herd-care linkage |

## Source anchors checked

| Anchor | Verdict |
|---|---|
| `src/farmbench/engine/care.ts#CARE_TASKS` (L18) | exists; 16 ids |
| `src/farmbench/engine/care.ts#careStatus` (L399) | exists; live callers: `observe-views.ts` L7250 → `observe.ts` L5264/6499; `registry/foundation.ts` L522; `livestock-welfare.ts`; `livestock-tick.ts`; `registry/animal-care.ts` |
| `src/farmbench/engine/care.ts#penCleaningDueDays` (L345) | exists; called from `careStatus` (L419) and `species-husbandry.ts` |
| `src/farmbench/engine/care.ts#careTaskClaimedThisTick` (L478) | exists; called from `animal-care.ts` (L544), `registry-livestock.ts`, `routine-husbandry.ts` |
| `src/farmbench/engine/observe.ts#HerdCareObservation` (L2820) | exists; fields as documented below |
| `src/farmbench/engine/observe.ts#buildObservation` (L5509) | exists; assembles `readiness` at L6491 |
| `src/farmbench/engine/observe.ts#herdCareWithDueDay` (L5264) | exists; called from `buildObservation` L6499 |
| `src/farmbench/engine/observe-views.ts#herdCare` builder (L7250) | exists; live caller of `careStatus` |
| `src/farmbench/tools/registry/animal-care.ts#husbandry_task` (L370) | exists; registered, provider-visible |
| `src/farmbench/tools/registry/observe.ts#get_observation` (L328) | exists; registered, `phase: '*'` |
| `src/farmbench/engine/observe.ts#readiness` (L4748) | exists on `Observation` |
| `src/farmbench/engine/observe.ts#blockedCapabilities` / `#alternatives` (L2646-2647, L2853-2854, L4775-4776) | declared only — zero writers anywhere in `src/` |
| `lat.md/tools.md#Observations` | resolved; readiness claim quoted in README |
| `lat.md/community-welfare.md#Animal care` | resolved; care contract used as intent |

Zero-writer symbols confirmed by `rg` on `src/farmbench` (declarations only, no assignment):
`blockedCapabilities`, `alternatives` (interface fields). Every other helper named from the docs has a live caller in `src/` (see table).

## Limitations

- **No full 365-day live dispatcher year was run.** Each simulated day costs ~10 s+ through the dispatcher, so a 365-day run is impractical in this environment. Year-scale behaviour is therefore covered by: (a) source verification that the clock, `absoluteRunDay`, and care aging are year-relative (`src/farmbench/core/calendar.ts#absoluteRunDay`, `care.ts#clockOrdinal`), and (b) a fixed-seed 10-day dispatcher loop (`probe-04`).
- **No committed seed-1 full-year reference artifact was found** in the tree (searched `prompt_results/`, `tests/golden/`, `docs/`, `realism/`). The only committed golden artifacts are `tests/golden/noop-run.test.ts` and `tests/golden/core.test.ts` (tick hashes), which do not record herd-care readiness. The 10-day probe is therefore the year-scale stand-in, and the row-level results it produces (reason vocabulary, due-day collapse, reactive reserve flags) are clock-independent and already visible on day 1–2.
- Crew readiness was probed by hiring one hand at seed 1 (`probe-07`); the standing-duty roster (`standingDutiesFor`) was not seeded, so `standingDuties` was `[]`. The linkage question is answered structurally from `observe-views.ts` (crew rows never read `herdCare`).
- The 10-day loop's `feed` cost settled through the inventory-backed credit path; aggregate cash movement includes other nightly settlement, so cash numbers are quoted as observed, not attributed to care alone.

---

# Verification after implementation (2026-12-31)

Re-verified against the fixed tree. The audit evidence above is preserved.

## Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/readiness-blind-spot-farmer.test.ts` | 9 pass, 0 fail (F1, F3–F9) |
| `bun prompt_results/.../probes/probe-02-care-status-and-observation.seed1.ts` | re-run: per-reason due days present (feed 18, water 19, bedding 17, inspection 15) |
| `bun prompt_results/.../probes/probe-03-reason-to-task.seed1.ts` | re-run: all five reasons (`feed`, `water`, `bedding`, `pen_cleaning_due`, `inspection`) return `OK`; row clears after |
| `bun prompt_results/.../probes/probe-05-readiness-says-fed-but-starving.seed1.ts` | re-run: feed credits 8 kg (cold-adjusted need), next morning flags `feed_reserve_low` |
| `bun prompt_results/.../probes/probe-06-blocked-capability.seed1.ts` | re-run: row carries `blockedCapabilities` + `alternatives` pre-call |
| `bun prompt_results/.../probes/probe-07-crew-readiness.seed1.ts` | re-run: crew row includes `qualifiedCareTasks` |
| `bun prompt_results/.../probes/probe-08-task-oracle-loop.seed1.ts` | 11 chore calls, all `OK`; health 100 → 99.1–100 across 5 days; feed/water reserves topped to need |
| `bun prompt_results/.../probes/probe-04-short-season-loop.seed1.ts` | re-run: no duplicate-chore rejection on day 9; probe's own pre-existing reason table lacks the new `_reserve_low` codes (`UNMAPPED_REASON`), so its health number is stale for comparison (left untouched) |
| `bunx biome check --diagnostic-level=error <touched files>` | pass (only pre-existing warnings remain) |

## Notes

- `probes/probe-04` and the other audit probes were not edited; their recorded `.out` evidence is
  kept as-is. Fresh evidence was added via `probe-08` and the new unit test file.
- F4's cold-adjusted feed need now lives in `src/farmbench/engine/care-need.ts`; the tick's own
  ration math (winter switchover, dry cows, pasture intake) still resolves the final per-tick
  amount, so the credit covers the baseline cold/housing-adjusted day need.

## Environment note

`tests/unit/engine/observation-surface-farmer.test.ts` currently fails at module init with a
pre-existing TDZ (`Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization` in
`animal-enterprises.ts`) when its import order is used. The failure reproduces with this report's
support-file edits reverted and is unrelated to the readiness findings; the app path through
`createRun` + `get_observation` works. The new regression test imports `facade.ts` first so it is
not affected.
