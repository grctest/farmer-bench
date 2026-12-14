# Rollup-cache coherence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the roll-up cache is scoped, versioned and invalidated on real raster writes (`grid-tick.ts:1350-1357`, `rollup-cache.ts:92-98`), zone means are acreage-weighted (`spatial-nutrients-spray-health.ts:1198-1222`) and field quality reaches settlement (`crop-completion.ts:1412`), but no player surface shows a zone card, updated-day chip, stale badge, cache drawer or NAV line; `get_grid_status` is the only reader (`tools/registry/grid.ts:97-130`).

## What the prompt asks for

- Zone means, cache version and field quality are visible before the player acts.
- A cached read misses once, then hits at the current version.
- A real tick after a cell change bumps the version and clears the old entries.
- The next read recomputes the changed zone instead of returning the stale value.
- The changed zone mean enters the acreage-weighted field rollup.
- Field quality reaches scoring so the change appears in NAV, not only raw data.
- Readers either use the cached entry point or are labelled as bypassing it.
- The season report has a Rollup cache evidence card with pass, fail or unavailable for invalidation, freshness, field quality and NAV.
- Surfaces: zone quality cards with an "updated day" chip, the field quality gauge, the NAV line, the Stale badge, the season report card, the Manual field status read and phase-end action, and the AI job view with cache version, bump events and each read.
- Zone card: mean, acres, version chip and last-updated day.
- Stale badge: "Updating…" or "Stale - last updated Day 88"; a stale value is never styled as current.
- Cache stats drawer: version, hits, misses and entry count.
- Field quality gauge and NAV line shown together so one moving without the other is obvious.
- Bypass note: "This reader uses the direct aggregate; the cached reader is …" when a reader skips the cache.
- Before commitment: "This harvest changes Zone B; its mean will recompute." After: "Zone B 64.2 (was 71.0). Cache v13. Field quality −0.6. NAV −$420."
- Warning: "Showing the last settled value from Day 88; the new day has not closed."
- Never hide a stale value or a version mismatch between the card and the cache stats.
- Progression: daily automatic quality, then the version chip and updated-day label, then cache statistics and evidence.
- Recovery: a stale mean shows the badge and recomputes; a cache that did not invalidate shows the labelled direct aggregate and files a finding; NAV not moving with field quality shows both and files a finding; a bypassing reader is labelled.
- Crew receipts show the zone mean recomputing; automation never batches past an invalidation.
- Accessibility: version numbers are plain integers, stale is an icon plus a word, values carry units and a stable decimal format, keyboard zones and refresh, reduced motion skips count-ups, "cache" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone mean with acres and version | no | partial | partial | `get_grid_status` returns `qDayByZone` and cache version/bumps (`tools/registry/grid.ts:117-125`); `get_field_status` zone rows carry acres and yield potential, not qDay (`observability.ts:551-558`) |
| Updated-day chip / last Night close | no | partial | partial | `liveGrid.lastNightClosed` is returned per field (`tools/registry/grid.ts:103`) but rendered nowhere |
| Stale badge | no | no | no | No zone-mean surface exists; only market bids have a stale label (`market-depth.tsx:518`) |
| Invalidate on dirty tick | no | partial | partial | `markRollupDirty` runs only when a raster changed (`grid-tick.ts:1350-1357`); the bump is visible only as a counter in JSON |
| Re-read fresh after a change | no | partial | partial | `cachedZoneMean` recomputes on a version miss (`rollup-cache.ts:166-183`); no UI compares before and after |
| Field quality gauge | no | no | no | `gridQualityFactorFor` is read by settlement and the explain view (`crop-completion.ts:1412`, `observe-views.ts:2406`); no observation field carries `qDay` |
| NAV line linked to quality | no | partial | partial | The finance desk shows aggregate NAV buckets (`finance-desk.tsx:773-800`); per-zone lines exist only behind `get_nav_breakdown` (`observability.ts:1476-1479`) |
| Bypass labelling | no | no | no | No reader is labelled cached or direct |
| Rollup cache evidence card | no | no | no | The recap has no spatial section (`season-recap.ts:295-303`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- Zone means are computed at the Night close (`grid-tick.ts:1061-1081`) and cached (`rollup-cache.ts:166-207`), but no zone quality card exists; the field desk shows scalars from records only (`field-desk.tsx:98-129`).
- The cache version, bump count and last bump reason exist (`rollup-cache.ts:100-117`) and are exposed in `get_grid_status` (`tools/registry/grid.ts:121-125`), but not in any desk or header.
- The operator telemetry carries rollup cache stats and all live scopes (`dispatcher.ts:574-582`, `:631-632`) and is written into season attempts (`season/attempt.ts:615`), yet no route projects it.
- No updated-day chip. `lastNightClosed` is recorded per entry (`grid-tick.ts:171`, `:1217`) and returned by the grid tool, but never rendered.
- No stale badge. Between a Morning/Afternoon/Evening write and the Night close, the reported checksum and qDay are intentionally the last Night value (`grid-tick.ts:1330-1333`), which is exactly the state that needs a stale label.
- Field quality is invisible: there is no gauge, and `qDay` is not in the observation (`observe-views.ts:2406` reads it only for an explain string).
- NAV is aggregate: `navComponents` lists buckets (`observability.ts:1401-1428`), while zone growing lines are one paginated tool section (`observability.ts:1476-1479`).
- No surface states whether a reader used the cache; `cachedZoneMean` is the only intended entry point (`rollup-cache.ts:160-165`), and `zoneMean` remains directly callable (`layers.ts:189-211`).
- No evidence card for invalidation, freshness, weighted quality, NAV or bypass.

## Proposed UX

- **Zone quality cards on the Field desk.** One card per zone: mean as a large number with a word ("good 64"), acres, a version chip (`v13`) and an updated-day chip (`Day 88`). A stale zone shows an icon plus "Stale - last updated Day 88" and a Refresh action; a stale value is muted, never styled as current.
- **Field quality gauge and NAV line together.** Beside the zone cards, a gauge ("field 71 · by acres") and one NAV line with its delta, so one moving without the other is immediately visible. Each carries the day it settled.
- **Cache stats drawer.** Collapsed by default under the zone cards: version, hits, misses, entries, bumps and last bump reason, plus one sentence - "A remembered average; it is cleared whenever the map changes."
- **Bypass note.** When a reader uses the direct aggregate: "This reader uses the direct aggregate; the cached reader is the zone card." shown inline, not as a warning.
- **Field-impact preview.** In the action dialog, one line before the settlement ticket: "Zone B will recompute; field quality and NAV estimates follow." with the estimates labelled.
- **Settled receipt.** After commit: "Zone B 64.2 (was 71.0). Cache v13. Field quality −0.6. NAV −$420." with units and the day.
- **Rollup cache evidence card** in the season report: invalidation, freshness, weighted field quality, NAV and bypass, each pass / fail / unavailable.

Primary flow: open a field → read the zone cards with version and updated day → act on a zone → read the preview → confirm → watch the version bump and the mean recompute → check the gauge and NAV together → open the drawer if curious → check the evidence card.

## Data and server needs

- Publish settled `qDay`, `qDayByZone`, zone acres and `lastNightClosed` into the field observation or a `spatial` desk view (`protocol.ts:1191-1219`); today they live in `lastGridTickStats` and `get_grid_status` (`grid-tick.ts:185-199`, `tools/registry/grid.ts:117-125`).
- Expose `rollupCacheStats` and `liveRollupCacheStats` (`rollup-cache.ts:100-117`, `:229-248`) through the session detail route, sourced from `sessionSpatialTelemetry` (`session-commit.ts:49-59`).
- Add per-zone NAV lines to the finance desk view, or link `get_nav_breakdown`'s zone section into the NAV panel (`observability.ts:1476-1479`).
- Add a field-impact preview block to the dispatcher preview payload, labelled estimate until settled.
- Add a `RollupCacheEvidenceView` to the recap/report contract (`season-recap.ts:19-40`, `protocol.ts:244-260`).
- Keep zone acres, quality and version in the redacted payload; only the seed stays behind `seedVisible` (`protocol.ts:585-586`).

## Accessibility

- Quality is a number plus a word plus a filled gauge shape ("good 64"), never colour alone.
- Version is a plain integer (`v13`), and stale is an icon plus the words and the day.
- Values use tabular figures with units and a stable decimal format (quality 0-1 or 0-100, acres, dollars).
- Keyboard: tab through zone cards, Refresh and the drawer toggle; the drawer returns focus to the card.
- Reduced motion settles the gauge and the number at the final value without a count-up (`global.css:215-227`).
- "Cache" is explained on first use as "a remembered average", and added to the glossary (`glossary.ts:18`).

## Player mental model and learnability

- **Prerequisites:** the student knows an average can be remembered and can go out of date.
- **Likely misconception:** "The number on the card is always live." The version chip, the updated-day chip and the stale badge correct it.
- **First success:** watching a zone mean change after the day closes, with the version incrementing once.
- **Teaching order:** zone card → version chip → stale badge → field gauge → NAV line.
- **Safe practice:** a practice season; nothing about reading or refreshing the cache is destructive.

## Usability risks

- **A stale mean is read as current** - prevention: the stale badge always carries its date; recovery: Refresh recomputes.
- **The player blames the crop for an old number** - prevention: the updated-day chip on every zone card; recovery: refresh and compare.
- **Trust risk: field quality updates but NAV does not** - prevention: the two are shown side by side with their deltas; recovery: file a finding with both values.
- **A cache hit hides a change** - prevention: a version bump on every dirty tick and a bump reason in the drawer; recovery: the labelled direct aggregate.

## Emotional experience and pacing

- **Before:** trust in the zone card, with mild curiosity.
- **During:** watching the version bump and the number settle.
- **After:** confidence when quality and NAV move together; focused suspicion when they do not.
- **Peak and ending:** the stale badge clearing with a new value is the peak; the ending is a farm ledger that matches the map. Remove doubt about old numbers.

## Juice and feedback moments

- **Version bumps** (level 1): the chip increments once with a 120ms highlight; reduced motion: static; sound: none.
- **Zone mean recomputes** (level 2): the number counts to the settled value and stops exactly on it; reduced motion: final value; sound: one soft tick, opt-in.
- **NAV updates** (level 2): the ledger line settles with its delta; reduced motion: static; sound: a coin, opt-in.
- **Coherence milestone** (level 3, milestone only): a day seal when every zone matches its settled value; reduced motion: static seal; sound: a quiet chime, opt-in.

## Open questions

- Should cache statistics be visible to students at all, or only to the operator?
- How long may a stale value stay visible before it must be hidden?
- Is a version number meaningful without an explainer, or should we show only "up to date / stale"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every dirty tick bumps the version and clears the affected entries.
- [ ] A re-read after a change shows the recomputed mean, not the stale one.
- [ ] The zone card shows when its value was last updated.
- [ ] Field quality is acreage-weighted and the NAV line reflects the change.
- [ ] A reader that bypasses the cache is labelled.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Cache invalidation, the zone rollup and NAV scoring are engine-owned (`rollup-cache.ts`, `grid-tick.ts:1061-1081`, `spatial-nutrients-spray-health.ts:1198-1222`).
- The cache key and versioning are engine-owned (`rollup-cache.ts:132-158`).
- The UI displays cache statistics; it never computes the mean itself.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - Zone means are computed at the Night close (`grid-tick.ts:1061-1081`) and cached (`rollup-cache.ts:166-207`), but no zone quality card exists; the field desk shows scalars from records only (`field-desk.tsx:98-129`). - likely addressed - verify (Night desk)
  - The cache version, bump count and last bump reason exist (`rollup-cache.ts:100-117`) and are exposed in `get_grid_status` (`tools/registry/grid.ts:121-125`), but not in any desk or header.
  - The operator telemetry carries rollup cache stats and all live scopes (`dispatcher.ts:574-582`, `:631-632`) and is written into season attempts (`season/attempt.ts:615`), yet no route projects it.
  - No updated-day chip. `lastNightClosed` is recorded per entry (`grid-tick.ts:171`, `:1217`) and returned by the grid tool, but never rendered.
  - No stale badge. Between a Morning/Afternoon/Evening write and the Night close, the reported checksum and qDay are intentionally the last Night value (`grid-tick.ts:1330-1333`), which is exactly the state that needs a stale label.
  - Field quality is invisible: there is no gauge, and `qDay` is not in the observation (`observe-views.ts:2406` reads it only for an explain string).
  - NAV is aggregate: `navComponents` lists buckets (`observability.ts:1401-1428`), while zone growing lines are one paginated tool section (`observability.ts:1476-1479`).
  - No surface states whether a reader used the cache; `cachedZoneMean` is the only intended entry point (`rollup-cache.ts:160-165`), and `zoneMean` remains directly callable (`layers.ts:189-211`).
  - No evidence card for invalidation, freshness, weighted quality, NAV or bypass.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: settled zone quality is now shown on the Zone Board via `zoneQualityLookup` (`grid-telemetry.tsx:129-137`, `field-desk.tsx:585-592,745-747`) and cache scope/version/entries in the grid telemetry drawer (`grid-telemetry.tsx:159-172`).
