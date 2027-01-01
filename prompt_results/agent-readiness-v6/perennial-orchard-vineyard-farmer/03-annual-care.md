# 03 — Annual care

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

`prune_perennial_block`, `thin_perennial_fruit`: wrap-around windows, once-per-year gates, cash costs, crop-load bounds, missed-window alerts, retry without duplicate charges.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `prune_perennial_block` order 146.7, `thin_perennial_fruit` order 146.8, domain `field_work`, phase `M/A/E`; one registration each (`tools/registry/perennial-blocks.ts:244,301`) | source-verified |
| Exposed (schemas) | Hand-written closed schemas: prune requires `fieldId|field_id`; thin requires `fieldId|field_id` + `cropLoadPct` (number) | source-verified |
| Reachable | No availability predicate; handler checks `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `PRECONDITION_FAILED` (outside window / already pruned this season / already thinned this year), `VALIDATION_ERROR` (cropLoad outside 0..100), `INSUFFICIENT_FUNDS`, owner-hours gate | source-verified |
| Executed | `pruneBlock`, `thinFruit` (`engine/perennial-blocks.ts:511,565`); owner hours 2 each (`PERENNIAL_OWNER_HOURS`), charged once after success (`chargePerennialHours`) | source-verified |
| Effective | Prune writes `lastPruneYearIndex/Day`, `lastPruneSeasonStartYear` and clears `frostInjuryPct`; thin writes `lastThinYearIndex/Day`, `cropLoadPct` (rounded 0..100). Both post `labor` debit / `cash` credit via `applyBlockWork` | source-verified |
| Wrap-around | `inWindow` handles `start > end`; `careSeasonStartYear` assigns days ≥ start to the current year and earlier days to the previous year, so a day-355 prune and a day-10 prune are one season; `lastPruneSeasonStartYear` tolerates legacy `lastPruneYearIndex/Day` | source-verified |
| Duplicate-charge guard | Prune: season-start-year comparison; thin: `lastThinYearIndex === yearIndex`. A refused call returns the original state (no ledger move) | source-verified |
| Scheduler/Night | None — synchronous paid action. Night: `structuresWearNight` wears the block structure; `winterInjuryStampedField` writes injury on cold nights (prune clears it) | source-verified |
| Persisted state / invariants | `cropLoadPct` bounded 0..100 in `assertExpansionState`; prune stamps are plain persisted fields | source-verified |
| Observation | `perennial:prune:<field>` / `perennial:thin:<field>` alerts with `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`, severity; `perennialBlockView` publishes `pruneWindowOpen`, `pruneNextOpenDay`, `thinWindowOpen`, `thinNextOpenDay`, `pruneDue`, `thinDue`, `nextTool`; `careWindowData` attaches window info to both successes and rejections | source-verified |
| Ledger / NAV | Cost = `max(1, round(acres × profile.pruneCostCentsPerAcre|thinCostCentsPerAcre))`, posted to `labor`/`cash`; no NAV effect beyond cash | source-verified |

## Detail

- **Crop-load bounds**: `thinFruit` rejects non-finite or <0 / >100 with `VALIDATION_ERROR`; the profile target is the neutral point.
- **Quality effect** (`perennialBlockFactor`): an unpruned current season multiplies quality by 0.85; `cropLoadPct` above target multiplies by `1 − min(0.25, (load − target) × 0.005)`. Verified: a prune at day 1 (dormant window 340–60, season −1) removes the 0.85 penalty for a strawberry block harvested on day 2.
- **Missed-window alert bug (F-03)**: `daysPastWindow` returns `365 − end + day` for a non-wrap window that has not opened yet (e.g. strawberry thin window 90–150 on day 2 → "217 day(s) late"), and for a wrap window before its start (day 340 with window 350–70 → "270 day(s) late"), inflating severity to high/medium.
- **Retry**: a second prune in the same season and a second thin in the same year both return `PRECONDITION_FAILED` with `state` unchanged; no cash is charged.
- **Care is never blocking for harvest**: harvest does not require pruning or thinning; it only scores lower quality.
- **Thin at the target load (F-06)**: a block is established at `targetCropLoadPct`, so paying for a thin at the same value has zero quality effect; the `perennial:thin` alert still pushes the action.

## Status

- Exposed: pass · Reachable: pass · Executed: pass · Effective: pass · Observable: **partial** (F-03) · Settled: pass · Repeatable: pass
- **Verdict: functional with observation defects (source-verified; runtime not re-probed)**
- Open issues: F-03 (late count/severity), F-06 (thin at target is a zero-effect paid action), F-07 (owner-hour rejection names `end_day`).

## Post-remediation status (2026-12-31)

F-03, F-06 and F-07 are implemented and verified. Pre-window alerts no longer report late days, an unthinned crop year carries `UNTHINNED_CROP_LOAD_UPLIFT_PCT` over-crop so paid thinning has a real quality effect, and owner-hour refusals name `advance_one_day`. The stage is functional.
