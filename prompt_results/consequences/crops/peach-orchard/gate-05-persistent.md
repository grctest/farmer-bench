# Gate 5 — Persistent

**Verdict: PARTIAL.** Every written block and structure field survives tick, phase and year rollover;
the one advertised persistence (a skipped-harvest marker) is not actually written when the harvest is
skipped.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | Care/harvest/remove tools; `get_perennial_status`; `get_field_status`. |
| Registration / availability predicate | As gate 1. |
| Handler | `perennial-blocks.ts` handlers; `observability.ts#getFieldStatus`. |
| Engine mutation | Block patches in `applyBlockWork`, `recordBlockWinterInjury`, `recordBlockYield`, `backfillSkippedYears`, `removeBlock`. |
| Scheduler / Night caller | No code clears block fields at year rollover; only the frost stamp and structure wear are Night-written. |
| Persisted state | All `perennialBlock` fields plus field-level harvest/removal year stamps; structure condition/resale. |
| Observation / alert | Year-indexed stamps surface as unchanged alerts after rollover. |
| Recovery action | Prune/thin/harvest/remove consume the stamps. |
| Buyer / disposal gate | N/A for persistence. |
| Ledger / NAV settlement | Ledger postings are append-only; structure resale persists in state. |
| Exact source symbols | `lastPruneSeasonStartYear` (persisted field and same-named engine helper), `careSeasonStartYear`, `lastThinYearIndex`, `yieldHistory`, `MAX_BLOCK_YIELD_HISTORY`, `recordBlockSkippedYear`, `backfillSkippedYears`, `boundedYieldHistory`, `structuresWearNight`. |
| Evidence class | source-verified. |

## What persists

- **Care stamps.** `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`, `lastThinYearIndex`,
  `lastThinDay` are ordinary block fields; no rollover code removes or rewrites them. The season
  identity is deliberately wrap-aware: a prune on day 355 of year 0 and one on day 10 of year 1
  belong to the same dormant season (`careSeasonStartYear`), so the once-per-season guard cannot be
  reset by crossing New Year.
- **Yield history.** `yieldHistory` is capped at `MAX_BLOCK_YIELD_HISTORY = 4` by
  `recordBlockYield` (`slice(-4)`) and `boundedYieldHistory`; the invariant module bounds entries
  to four bounded annual observations.
- **Age.** `establishedYearIndex` is never rewritten; age is derived from the clock.
- **Structure condition/resale.** `structuresWearNight` runs every 30th day and writes condition and
  resale through `applyStructureConditionWrite`; the written-down values persist in state.
- **Field harvest/removal stamps.** `lastPerennialHarvestYearIndex` and
  `lastPerennialRemovalYearIndex` live on the field, survive block removal and re-establishment, and
  are the once-per-year authority.

## What does not persist

- **Skipped-harvest marker.** `recordBlockSkippedYear` has no caller. The only skipped entries are
  written by `backfillSkippedYears` inside a *later* `harvestBlock`. If the agent skips the bearing
  year and never harvests again, no marker is written and the block carries no negative history; it
  simply remains a structure-valued asset. This contradicts the documented "skipped years persist via
  recordBlockSkippedYear" reading (**P8**).
- **Unharvested lot status.** There is no persisted "unharvested" flag on the block; the only trace is
  the absence of a yield record and the derived `perennial:harvest` alert (which itself requires
  `day > 150`).

## Boundary assertions (source-derived, not executed)

At day 365 and day 730:

- `establishedYearIndex`, `lastPrune*`, `lastThin*`, `cropLoadPct`, `yieldHistory`, `frostInjuryPct`
  and `diseasePressurePct` are unchanged by the clock roll (no writer runs on rollover).
- `PERENNIAL-<fieldId>` keeps its condition/resale minus the monthly 0.5-point wear.
- A prune stamp from the prior dormant season still suppresses a second prune in the same wrap season.
- A thin stamp from the prior year does **not** suppress this year's thin (guard is `=== clock.yearIndex`).

## Gate-specific finding

- **P8 (Medium)** skipped-harvest marker is never written at skip time.
