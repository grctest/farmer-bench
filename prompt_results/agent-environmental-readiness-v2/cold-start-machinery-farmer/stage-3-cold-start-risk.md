# Stage 3 — Cold-start risk (cold-start farmer)

Verdict: **Risk is real; the cited constant is missing** (`F-02`).

## What works

- **[S]** `machinery.ts#coldStartFailureRisk:1307-1313` returns 0.25 for summer diesel on a freezing day and 0 otherwise; `sprayerWaterFreezeRisk:1322-1323` mirrors 0.25 for implements with residual water.
- **[R]** `coldStartFailureRisk(false, true) === 0.25`, `coldStartFailureRisk(true, true) === 0` — winter diesel genuinely removes the risk.

## What is broken / missing for an AI agent

- **[S]** `F-02`: no `COLD_START_UPSET_PCT` exists in `src/`; both magnitudes are inline literals, so an agent cannot quote a stable published band from status or docs.
- **[S]** The comment at `machinery.ts:1319-1320` claims a shared "published" band, but nothing publishes it.

## Fix

Export the named constant from `machinery.ts`, consume it in both helpers, and publish it in the machinery status/observation payload.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1307-1324`. [R] Node TS-strip probe of `coldStartFailureRisk` for `(false,true)` and `(true,true)`.
