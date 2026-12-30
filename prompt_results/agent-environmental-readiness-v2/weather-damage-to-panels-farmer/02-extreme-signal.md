# 02 — Extreme signal

## Scope

`CALIBRATED_EXTREMES`, `extremeEnabled`; can hail, derecho and blizzard actually
occur with real intensity?

## What the docs promise

`lat.md/weather.md` says calibrated extremes are published as metadata, that
`DEFAULT_ENABLED_EXTREME_PACK` enables the extreme pack, that `extremeEnabled`
gates heavier scenarios, that `extremeAnnualProbability` is the annual rate, and
that `get_extreme_outlook` publishes `declaredTrigger`, `triggerBasis`,
`aspirational` and `liveBand` when `includeDeclaredTrigger` is true.

## Source evidence (`source-verified`)

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` declares eight
  calibrated extremes including `derecho` (15-20y), `severe_hail` (3y),
  `blizzard` (4y), `heat_dome`, `major_flood`, `severe_drought`,
  `late_spring_frost`, `early_autumn_freeze`.
- `DEFAULT_ENABLED_EXTREME_PACK = CALIBRATED_EXTREMES.map(e => e.id)` — all
  enabled by default; `extremeEnabled` is a simple `includes`.
- `src/farmbench/engine/events.ts#createEventSystem`: **only** `heat_dome` reads
  `enabledExtremePack` (`heatDomeArmedForYear`, line ~653/794). Every other
  severe event (`hail`, `derecho`, `blizzard`, `wind`, `storm`, `flood`, ...)
  rolls from the catalog `annual_probability` regardless of the pack.
- `src/farmbench/engine/events.ts#stagedEventNotices` builds watch/warning
  notices for the catalogs' probabilities; `heat_dome` and `theft` are excluded
  from the staging loop.
- `src/farmbench/tools/registry/events.ts#eventsToolEntries` →
  `get_extreme_outlook` reads `eventId` and `includeDeclaredTrigger` from the
  args and calls `extremeAnnualProbability(eventId)` + `extremeEnabled(eventId,
  enabledPack)`.

## Runtime probe (`runtime-probed`)

Event-system sweep over 365 days with the real catalog, seed 1-12 (events
system only, no agronomy):

| Seed | Storm-family events triggered |
|---|---|
| 1 | storm |
| 2 | derecho, storm ×2, blizzard |
| 3 | none |
| 4 | storm, blizzard |
| 5 | none |
| 6 | storm |
| 7 | none |
| 8 | wind ×2, hail |
| 9 | wind, hail |
| 10 | blizzard ×2 |
| 11 | blizzard ×2 |
| 12 | blizzard, flood, winter_storm, derecho |

So hail, derecho and blizzard do occur naturally with the default pack.

Dispatcher probe (`invokeTool`, seed 1):

- `get_extreme_outlook {}` → `OK`, heat-dome fields only.
- `get_extreme_outlook { eventId: 'hail' }` → **`VALIDATION_ERROR`** "must NOT
  have additional properties" (the provider schema is built from the description
  and retains only paging/date keys).
- `get_extreme_outlook { eventId: 'severe_hail', includeDeclaredTrigger: true }`
  → same `VALIDATION_ERROR`.
- Called directly on the handler (bypassing schema), `eventId: 'hail'` throws
  `RangeError: unknown calibrated extreme: hail` because the calibrated id is
  `severe_hail`. At the dispatcher that throw classifies as
  `HARNESS_ERROR` (`harness: true`) via `classifyToolError`.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Partial — events are real and frequent; the signal surface is broken.**

## Gaps and fixes

1. **`get_extreme_outlook` cannot be used for hailstorm/derecho/blizzard.**
   The provider schema (`src/farmbench/tools/registry.ts#fallbackInputSchema` for
   read-only tools) only keeps ids named in the description. Add `eventId` and
   `includeDeclaredTrigger` to the tool's `inputSchema` (or a hand-written schema
   like `retire_enterprise`), and mention every calibrated extreme in the
   description.
2. **Extreme ids ≠ catalog event ids.** `severe_hail` vs `hail`, `major_flood`
   vs `flood`, `severe_drought` vs `drought`, `late_spring_frost` vs `frost`.
   `get_extreme_outlook`'s `triggered` lookup (`state.events` by `eventId`) can
   never be true for those, and the RangeError is a harness fault for input that
   looks reasonable to the model. Add an id alias map (catalog id → calibrated
   id) in `calibrated-weather.ts` and resolve it in
   `eventsToolEntries.get_extreme_outlook`; validate `eventId` and return
   `UNKNOWN_ID` instead of throwing.
3. **`enabledExtremePack` does not gate anything except heat_dome.** Either
   apply `extremeEnabled(catalogIdAlias, enabledPack)` to every storm-family
   event in `createEventSystem` or stop advertising it as a pack control.
4. **Probability mismatch.** `extremeAnnualProbability('severe_hail')` = 0.333
   while the live `hail` catalog rate is 0.20. Reconcile the calibrated return
   interval (3 y) with the catalog rate, or route the catalog roll through
   `extremeAnnualProbability`.
5. **Extreme warnings do not point at structures.** The `hail` catalog entry has
   `affected_systems: ['agronomy']`, so `eventEnablingTool` resolves to
   `scout_field`. Add `structures` to the affected systems (or special-case hail)
   so the warning names `get_structure_status` / `repair_structure`.

