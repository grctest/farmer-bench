# Verification

Verified 2026-12-29 against the current `src/`, `lat.md/` and `prompt_results/` tree. Probes were run with Bun 1.3.14 in the project root using `--seed 1` and the dispatcher (`src/farmbench/runner/dispatcher.ts#invokeTool`, line 961).

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read the current source and `lat.md` text; every claim cites file + symbol. |
| `runtime-probed` | Executed the fixed-seed `--seed 1` dispatcher with `get_observation` / `end_phase` calls. |
| `injected-state-probe` | Fixed-seed `--seed 1` run whose `state.notices` was seeded with a synthetic 130-notice burst to reach the cap deterministically; disclosed because the burst was not produced by 130 simulated days. |
| `committed-artifact` | Read a committed seed-1 artifact (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`). |

## Source anchor checks

| Anchor | Resolves | Note |
|---|---|---|
| `lat.md/core-primitives.md#Identifiers` | yes | describes `uniqueNoticeId`, `stableNoticeId` |
| `lat.md/tools.md#Observations` | yes | describes compact views and the bounded notice slice |
| `lat.md/runner-internals.md#Observation and result caching` | yes | describes `cachedObservation` / `observationCacheKey` |
| `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES` | yes (re-export, line 4985) | defined in `src/farmbench/engine/observe-views.ts:138` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes (line 5509) | builds the whole observation |
| `src/farmbench/core/ids.ts#uniqueNoticeId` | yes (line 335) | delegates to `uniqueId` (line 271) |
| `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` | yes (line 138) | value `100` |
| `src/farmbench/providers/prompt.ts` notice trim | yes (lines 725-729) | `slice(-25)` with no count update |
| `src/farmbench/runner/observability.ts#applyObservability` | yes (line 336) | sets `noticesShown` only for non-full levels |

## Fixed-seed probes run

All probes used `--seed 1` via `createRun({ seed: '1' })` + `createSession` + `invokeTool`.

1. **Tool exposure (runtime-probed)** — `get_observation` at day 1 morning: code `OK`, `noticeCount: 0`, `notices: []`, no `noticesDropped` field.
2. **Natural accumulation (runtime-probed)** — only `end_phase` calls, observation sampled at morning:
   day 2 `noticeCount 17` → day 11 `53` → day 22 `99` → **day 23 `noticeCount 103`, `notices.length 100`, `noticesDropped 3`, `actionableNotices 81`, id-sorted `true`** (276 `end_phase` calls, ~4.1 notices/day).
3. **Cap burst (injected-state-probe)** — seed-1 run with 130 injected notices (10 pond `POND_*`, 110 `CROP_NOT_MATURE`, 10 `MARKET_REPORT`, inserted in a scrambled order):
   `noticeCount 130`, `notices.length 100`, `noticesDropped 30`, `actionableNotices 130`, id-sorted `true`, first id `NOTICE-ACTION-031`, last id `POND-010`, pond kept 10/10, 30 dropped notices all mapped to enabling tools, no `severity` key on any notice.
4. **Observability and prompt rechunk (runtime-probed, same burst)** —
   - `get_observation` (full): 100 notices, `noticesDropped 30`.
   - `buildDayPrompt(session, 1, 12000, ...)`: `notices.length 25`, `noticeCount 130`, **`noticesDropped 30` (stale, true gap 105)**, **`noticesShown` absent**, `actionableNotices 130` (stale), sorted `true`, first `NOTICE-ACTION-106`, `window.trimmedSections` includes `notices`.
   - `buildDayPrompt(..., { observability: 'reduced' })`: `noticesShown 78` while the final prompt carries 25 notices (also stale).
5. **Mixed actionable/passive burst (injected-state-probe)** — 60 actionable + 60 passive (120 total): shown 100 = 60 actionable + 40 passive; `noticesDropped 20`; sorted `true`; all 20 dropped were passive (no enabling-tool loss while actionable ≤ 100).
6. **Id dedup (source + pure probe)** — `uniqueNoticeId('NOTICE-SAME', [])` → `NOTICE-SAME`; with the base taken → `NOTICE-SAME-2`; with `-2` also taken → `NOTICE-SAME-3`; `stableNoticeId` returns the key verbatim.
7. **Dedup invariant (pure probe)** — a list `['NOTICE-X', 'NOTICE-X-2']` makes `noticeDedupReport` report one `suffixedTwins` finding and `assertNoticeStableIdReemission('NOTICE-X', ...)` throws `re-emitting NOTICE-X changed its notice id` (latent defect, only exercised when `FARMBENCH_VALIDATE_SUMMARY=1`).
8. **Result size (source + probe)** — `get_observation` with 130 state notices serialized to 129,600 bytes, below `MAX_TOOL_RESULT_BYTES` 524,288, so the dispatcher did not truncate the observation itself.

## Year-scale evidence and limitation

A full 365-day live dispatcher run was not executed in this environment (the full-year reference takes hours; a single simulated day is seconds). Year-scale claims therefore rely on:

- the natural seed-1 route to the cap above (day 23, 103 notices, ~4.1/day);
- source verification that the slice is applied to the merged `allNotices` every observation;
- the committed seed-1 `docs/reference/scripted-year-baseline.json` (`days: 365`, `seeds: ["1","2","3"]`), which records outcome/NAV/profit/hash only and contains **no** notice telemetry — so it can confirm the year ran but cannot evidence notice-cap behaviour.

Extrapolation (clearly labelled, not a measured result): at ~4 notices/day a 365-day seed-1 year accumulates on the order of 1,500 notices, so the 100-cap would drop well over 1,000 every observation.

## Files touched

Only the markdown files in this report directory were written. `prior/` and `probes/` (not present in this run) were not modified. No source, test, catalog, config or `lat.md/` file was changed.

## Implementation verification (2026-12-31)

Commands run for the follow-up fixes:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/tier0-notice-id.test.ts` | 5 pass, 0 fail (includes F3 dedup and F4 Night-retention regressions) |
| `bun test tests/unit/providers/truncated-observation-farmer.test.ts -t "notice"` | 4 pass, 0 fail (includes F1 count-recompute and F2 actionable-ranking regressions) |
| `bun test tests/unit/engine/p0-observation-pipeline.test.ts` (with the prompt test file above) | p0 file 8 pass, 0 fail |
| `bun test tests/unit/providers/truncated-observation-farmer.test.ts` (full file) | 17 pass, 1 fail: pre-existing unrelated `transcript carries dropped totals` asserts `droppedDeadlineAlertIdsTotal > droppedDeadlineAlertIds.length`; both are 4 in the current tree. Not caused by the notice-cap changes (alert code untouched). |
| `bun test tests/unit/engine/id-uniqueness-report.test.ts tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` | 10 pass, 0 fail (F5 emit stable-id path confirmed) |
| `bunx biome check --write <7 touched ts files>` | Fixed 3 formatting issues; check passes |
| `timeout 120 lat check` | 281 pre-existing unrelated repo errors; no errors in `lat.md/providers.md`, `lat.md/tools.md`, `notice-retention.ts` or `prompt.ts` (filtered run returned no matches) |

Files touched by the fixes:
- `src/farmbench/providers/prompt.ts` — notice trim ranking + count recomputation
- `src/farmbench/engine/state/invariants-notice-dedup.ts` — event-key-aware dedup report/assert
- `src/farmbench/engine/state/record-state.ts` — optional `NoticeState.eventKey`
- `src/farmbench/engine/tick.ts` — explicit event-key invariant loop + Night retention hook
- `src/farmbench/engine/notice-retention.ts` — new bounded history helper
- `lat.md/providers.md`, `lat.md/tools.md` — prompt trim/retention documentation
- `tests/unit/engine/tier0-notice-id.test.ts`, `tests/unit/providers/truncated-observation-farmer.test.ts` — regression coverage

Golden/reference impact: Night retention and prompt trim accounting change year-scale state hashes and prompt content after day ~100; no golden/reference files were regenerated (`bun run golden:update` etc. intentionally not run). Existing committed reference artifacts remain stale/comparable only at pre-retention horizons.
