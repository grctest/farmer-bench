# Rollup cache coherence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the cache is real, world-scoped and version-keyed (`rollup-cache.ts:36-70`, `:124-183`), a raster-changing tick bumps it (`grid-tick.ts:1802-1809`), and the dashboard shows its scope, version, entries, bumps and last invalidation in the grid card plus a Field desk footnote (`grid-telemetry.tsx:188-218`, `field-desk.tsx:972-978`), with settled versus last-tick quality labelled in the Day close list (`grid-telemetry.tsx:701-705`); but no zone card carries a version chip or updated-day label, no stale badge exists, hits and misses are not projected (`protocol.ts:3765-3795`), and field quality is never shown beside NAV with deltas, so the player cannot see one move without the other.

## What the prompt asks for

- **See the state:** zone means, cache version and field quality are visible before the player acts.
- **Warm honestly:** a cached read misses once, then hits at the current version.
- **Invalidate on dirt:** a real tick after a cell change bumps the version and clears the old entries.
- **Re-read fresh:** the next read recomputes the changed zone instead of returning the stale value.
- **Flow upward:** the changed zone mean enters the acreage-weighted field rollup.
- **Reach NAV:** field quality reaches scoring so the change appears in NAV, not only in raw data.
- **Know the readers:** readers either use the cached entry point or are labelled as bypassing it.
- **Leave evidence:** a season report with pass, fail or unavailable for invalidation, freshness, field quality and NAV.
- Surfaces: zone quality cards with an "updated day" chip, the field quality gauge, the NAV line, the Stale badge and the Season report's Rollup cache evidence card; Manual gets the field status read and the phase-end action; the AI cockpit's job view shows cache version, bump events and each read.
- Controls: the zone is a picker, never a typed zone id; Refresh names the version it reads from; values use one fixed decimal format with units; the stale chip carries the day of the last settled value.
- Feedback: the preview names the zone and the direction of the mean change with field-quality and NAV consequences; the receipt keeps "Zone B 64.2 (was 71.0) - cache v13 - field quality -0.6 - NAV -$420" in place.
- Never hide a stale value or a version mismatch between the card and the cache stats.
- Accessibility: version as a plain integer, stale as icon plus word, units and stable decimals, keyboard through zones and Refresh, reduced motion skips the count-up, "cache" explained on first use, 360 px stacking, axe-clean drawer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone mean, cache version and field quality visible | partial | partial | no | Zone quality column (`field-desk.tsx:842-846`), per-zone bars (`grid-telemetry.tsx:513-519`), cache scope/version/bumps (`:198-217`), field `qDay` (`:441-445`); no version on a zone |
| Cached read misses once then hits | no | no | no | `cachedZoneMean` counts hits and misses (`rollup-cache.ts:166-183`) but `SpatialView` publishes neither (`protocol.ts:3765-3795`) |
| Dirty tick bumps version and clears entries | partial | partial | no | Engine: bump on raster change (`grid-tick.ts:1802-1809`) clears entries (`rollup-cache.ts:92-98`); UI shows the current version, bumps and last reason only |
| Re-read after change is fresh | no | no | no | No Refresh control on a zone; `get_grid_status` reads cached moisture only (`registry/grid.ts:68-79`) |
| Acreage-weighted field rollup | partial | partial | no | `cachedFieldRollup` weights zone means by acres (`rollup-cache.ts:185-207`); the UI states "field quality is weighted by acres" (`field-desk.tsx:749-751`) and shows zone share (`:806-810`), but no before/after |
| Field quality reaches NAV | partial | partial | no | Quality multiplies harvest yield at settlement (`crop-completion.ts:1415`, `crop-completion-harvest.ts:657`, `observe-views.ts:3027`); NAV is shown in the header (`farm-summary.tsx:224-235`), the Office KPI (`office-dialog.tsx:308`) and the NAV breakdown (`finance-desk.tsx:1436-1466`) with no quality link or shared delta |
| Readers labelled as cached or bypassing | no | no | no | Production readers all go through the cache (`rollup-cache.ts:166-207` is the only caller of `zoneMean`/`fieldRollup` in `src/farmbench`), but nothing in the UI says so |
| Rollup cache evidence card | no | no | no | Season recap has one informational cache row (`season-recap.ts:639-651`); no pass/fail rows for invalidation, freshness, weighting or NAV |
| Zone card with updated-day chip | no | no | no | Zone rows have no day, version or source field (`field-desk.tsx:842-846`) |
| Stale badge | no | no | no | No stale state for zone means anywhere; the only "stale" words in the dashboard are unrelated (`farm-desk.tsx:176-191`, `field-stand-card.tsx:48`) |
| Cache stats drawer | partial | partial | no | Version, entries, bumps and last reason are published (`observation.ts:4267-4273`); hits and misses are dropped even though `rollupCacheStats` returns them (`rollup-cache.ts:100-117`) |
| Field quality gauge beside the NAV line | no | no | no | Both values exist separately (`grid-telemetry.tsx:441-445`, `farm-summary.tsx:224-235`); no shared surface or delta pair |
| Phase-end action | yes | yes | no | "Next phase" button (`farm-summary.tsx:252-259`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **Zone values carry no provenance.** The Zone board prints a percentage or "not settled" (`field-desk.tsx:842-846`); it cannot say whether that number is the settled Night close or last tick's diagnostic, nor when it last changed. The field list labels the source only for the whole field (`grid-telemetry.tsx:701-705`).
- **Hits and misses are computed then dropped.** `rollupCacheStats` returns them (`rollup-cache.ts:100-117`) while `observation.ts:4267-4273` projects only version, entries, bumps and last reason.
- **No stale concept.** A qDay from an earlier day can sit on a zone card looking current; only the Day close list adds "(last tick stats - diagnostic only, not settled)" (`grid-telemetry.tsx:704-705`).
- **No refresh.** A player cannot force a re-read; `get_grid_status` returns cached moisture means (`registry/grid.ts:68-79`) but no quality re-read and no version in its label.
- **Zone-commit invalidation is not per world.** `notifyZoneCommits` bumps every live cache (`rollup-cache.ts:223-227`), so season B's version moves when A commits; it cannot serve stale data, but the prompt's "only the owning world's version" is not true of the signal.
- **Rollback clears entries without bumping.** A failed batch restores the grid and clears cache entries while leaving the version unchanged (`session-snapshot.ts:141-147`); a key at that version could be re-warmed from the restored raster, which is correct, but the version no longer describes the raster generation.
- **Quality and NAV live in different rooms.** Field quality is in the Field desk, NAV in the header, the Office KPI and the Finance desk (`farm-summary.tsx:224-235`, `finance-desk.tsx:1436-1466`, `office-dialog.tsx:308`); the journal witness even carries `navCents` per call (`protocol.ts:4251-4256`, `journal-panel.tsx:419-421`), but no surface pairs it with a quality delta.
- **No evidence.** The recap's cache row is a value, not a verdict (`season-recap.ts:639-651`); there are no invalidation, freshness, weighted-quality, NAV or bypass rows.

## Proposed UX

- **Zone card, upgraded:** zone name (never the raw id as the only label), acres and share, mean with its unit, a version chip `v13`, an "updated Day 88" chip, and a Stale badge with an icon and the word when the session clock has moved past the last close. A source line says "settled at Night close" or "last tick - not settled".
- **Post-action receipt in place:** "Zone B 64.2 (was 71.0) - cache v13 - field quality -0.6 - NAV -$420" in the zone card, with the Stale badge cleared and the changed numbers briefly outlined; the deltas are labelled as arithmetic on published values, not engine estimates.
- **Cache stats drawer from the version chip:** version, hits, misses, entries, last bump reason and day, plus one line - "A cache is a remembered average; it is recomputed when the version changes." A miss followed by a hit at the same version is shown as "2 reads, 1 recompute".
- **Field quality gauge beside the NAV line:** one compact row with quality (0-1, with a word) and NAV, each with a delta since the last settled close; one moving without the other is visually obvious.
- **Refresh action:** "Refresh zone (reads v13)" with a "Refreshing…" state instead of a silent disable; it re-reads the zone mean at the current version and says whether it was a hit or a recompute.
- **Bypass note:** a row that says "Every reader uses the cached path today" when true, and names any direct reader otherwise.
- **Evidence card in the season report:** invalidation, freshness, weighted field quality, NAV and bypass rows, each pass, fail or unavailable with one evidence line.
- **Coherence milestone:** at a full-day close where every zone card matches the cache version, a single seal (level 3) - earned, not routine.
- **Primary flow:** read a zone card -> act on a cell -> read the receipt -> open the cache drawer -> refresh -> compare quality and NAV -> open the evidence card.

## Data and server needs

- `SpatialView` should carry cache `hits` and `misses` from `rollupCacheStats` (`rollup-cache.ts:100-117`) in addition to the existing version, entries, bumps and last reason (`observation.ts:4267-4273`).
- `SpatialFieldView` should carry the quality source per field (it already does, `qualitySource`), the last close day (it already does via `lastNightClosed`), and a per-zone quality source; a per-zone day is not stored, so a zone chip must say "field close Day N" rather than invent a zone day.
- A read-only refresh endpoint that calls `cachedZoneMean` and returns the value, version and hit/miss outcome (`rollup-cache.ts:166-183`); it must not write rasters.
- A NAV delta per action: the journal witness already publishes `navCents` after a call and `navCentsBefore` when the state was unchanged (`protocol.ts:4251-4256`); the receipt can pair it with the field-quality change from the same observation.
- If the engine wants per-zone updated days or per-zone versions, that is an engine record change; the UI must not derive a zone day from the field.
- Per-world zone-commit invalidation and a version bump on rollback would need engine changes (`rollup-cache.ts:223-227`, `session-snapshot.ts:141-147`).

## Accessibility

- Version numbers are plain integers; Stale is an icon plus a word and is part of the card's accessible name.
- Every value carries a unit and a stable decimal format; deltas include a sign and the word "was".
- Keyboard moves through zone cards and the Refresh action; the cache drawer traps focus and returns it to the version chip.
- Reduced motion skips the count-up and shows the settled value; the receipt changes are static text.
- "Cache" is explained on first use as "a remembered average", and "stale" as "this number is from an earlier day".
- At 360 px zone cards stack with the version chip and updated-day label wrapping under the mean; no horizontal scroll.
- Axe: the Stale badge is not colour-only, and under reduced motion the settled value is announced once, without a count-up.

## Player mental model and learnability

- **Prerequisites:** the student knows an average can be remembered and go out of date.
- **Likely misconception:** "The number on the card is always live." The version chip and Stale badge correct it.
- **First success:** seeing a zone mean change after a day closes.
- **Teaching order:** zone card -> version -> Stale badge -> field quality -> NAV.
- **Safe practice:** a practice season; nothing about the cache is destructive.

## Usability risks

- **A stale mean is shown as current** - prevention: the Stale badge with its date; recovery: Refresh recomputes.
- **The player blames the crop for an old number** - prevention: the updated-day chip beside every mean; recovery: refresh.
- **Trust risk: field quality updates but NAV does not** - prevention: the two are shown together with deltas; recovery: file a finding with both values.
- **A cache hit hides a change** - prevention: a version bump on every dirty tick, shown as an event; recovery: a labelled direct aggregate.
- **A stale mean styled as current** - prevention: the stale chip keeps its date until a recompute lands; recovery: Refresh clears it.
- **A disabled Refresh with no reason** - prevention: while a tick is in flight the button reads "Refreshing…" instead of going silently disabled; recovery: the version chip shows when it last changed.

## Emotional experience and pacing

- **Before:** trust in the zone card, with a quiet "is this current?" doubt.
- **During:** watching the number update and the version tick together.
- **After:** confidence when quality and NAV move together.
- **Peak and ending:** the Stale badge clearing with a new value is the peak; the ending is a farm ledger that matches the map. Remove doubt about old numbers.

## Juice and feedback moments

- **Version bumps** (level 1): the chip increments and the old value fades; reduced motion: static; sound: none.
- **Zone mean recomputes** (level 2): the number counts to the settled value and the source line changes; reduced motion: final value; sound: a soft tick, opt-in.
- **NAV updates** (level 2): the ledger line settles beside the quality delta; reduced motion: static; sound: a coin, opt-in.
- **Coherence milestone** (level 3): a full-day seal when every zone matches; reduced motion: static; sound: a quiet chime, opt-in.

## Open questions

- Should cache statistics be visible to students at all, or only the version chip and the Stale badge?
- How long may a stale value stay visible before it must be hidden behind "updating"?
- Is a version number meaningful without an explainer, or should the card say "recomputed 2 times today" instead?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every dirty tick bumps the version and clears the affected entries.
- [ ] A re-read after a change shows the recomputed mean, not the stale one.
- [ ] The zone card shows when its value was last updated.
- [ ] Field quality is acreage-weighted and NAV reflects the change.
- [ ] A reader that bypasses the cache is labelled.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] The zone card shows the mean with a unit, the version as a plain integer and the last-updated day; no raw zone id is used as the label.
- [ ] A stale value is never styled as current and always carries its date.
- [ ] The post-action receipt keeps the recomputed mean, version, field-quality delta and NAV delta in place.
- [ ] At 360 px there is no horizontal overflow, and axe is clean with the cache stats drawer open.
- [ ] A test names the behaviour: change a cell, assert the version bumps and the next read is not the old mean.

## Core dependencies (out of scope)

- Cache invalidation, the zone rollup and NAV scoring are engine-owned (`rollup-cache.ts:82-98`, `grid-tick.ts:1802-1809`).
- The cache key and versioning are engine-owned (`rollup-cache.ts:124-158`).
- The UI displays cache statistics; it never computes the mean itself.
- Per-zone updated days, per-world invalidation and a rollback version bump are engine record changes, not UI derivations.
