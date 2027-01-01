# Stage 1 — Shell and routes

## Documented contract

`lat.md/web-client.md` says `AppShell.astro` provides one primary sidebar covering Farm, Manual, AI, Runs, Compare and Settings; Astro owns files under `src/_astro/src/pages`, each mounting one React island; dynamic identities travel in query parameters parsed by `route-query.ts` (`RUN_TABS` defines the run tab vocabulary); former Overview/Seasons/Jobs pages are gone.

## What works

- `src/_astro/src/layouts/AppShell.astro` renders a brand-only header and one nav with `/game`, `/play`, `/ai`, `/runs`, `/compare`, `/settings`, with active-state marking and a mobile nav.
- Pages exist for each nav target: `pages/index.astro`, `game.astro`, `play.astro`, `ai.astro`, `runs.astro`, `compare.astro`, `settings.astro` (plus the dev-only `pages/dev`). No dead nav path.
- `src/_astro/src/lib/route-query.ts#RUN_TABS` = `summary|replay|timeline|report|transcript`; `RunDetail.tsx#TABS` uses the same list. `route-query.test.ts` passes 10/10 (empty, run+tab, unknown tab dropped, overlong id dropped, round-trip, season/play/jobs/compare).
- `RUN_TABS` has live callers (`RunsScreen.tsx`, `RunDetail.tsx`).

## Broken or missing

- **Low — dead season routing helpers.** `SEASON_TABS`, `parseSeasonQuery` and `serializeSeasonQuery` in `route-query.ts` have no callers (`rg` finds only their own definition/test) because the standalone Seasons page was removed. The docs only name `RUN_TABS`, but this is a published helper with no caller.
- `RunDetail` displays tabs as `summary/replay/timeline/report/transcript`; the doc’s “diff” is folded into the replay panel rather than a separate tab, so no dead path.

## Fix

- Remove `SEASON_TABS`/`parseSeasonQuery`/`serializeSeasonQuery` and their tests if seasons are no longer a client route, or wire them into the season detail surface if that is planned.
