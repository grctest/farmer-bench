# Rollup-cache-coherence farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Field desk already publishes the ingredients the prompt wants: a Zone board with acreage-weighted quality and nutrient means (`src/_astro/src/components/game/field-desk.tsx:726-852`, `:962-965`), a "Roll-up cache vN after N invalidation(s) · last: reason" line (`:972-980`), cache scope/entries/bumps in world identity (`src/_astro/src/components/game/grid-telemetry.tsx:189-219`), and an honest "settled from the live day close" vs "last tick stats — diagnostic only, not settled" marker (`:702-706`, `protocol.ts:4157-4158`). What is missing is the *freshness contract*: no "Stale — last updated Day 88" badge, no Refresh control naming its version, no field-quality gauge beside the NAV line, no cache-stats drawer, no bypass labeling, no post-action receipt holding mean/version/quality/NAV deltas, and no Rollup cache evidence card. NAV lives in the farm summary (`farm-summary.tsx:224-226`), not next to zone quality, so a divergence is hard to notice.

## What the prompt asks for

- **See the state:** zone means, cache version and field quality visible before acting.
- **Warm honestly:** a cached read misses once, then hits at the current version.
- **Invalidate on dirt:** a real tick after a cell change bumps the version and clears old entries.
- **Re-read fresh:** the next read recomputes the changed zone, not the stale value.
- **Flow upward:** the changed zone mean enters the acreage-weighted field rollup.
- **Reach NAV:** field quality reaches scoring so the change appears in NAV, not only raw data.
- **Know the readers:** readers use the cached entry point or are labelled as bypassing it.
- **Leave evidence:** season report with pass / fail / unavailable for invalidation, freshness, field quality and NAV.
- **Surface:** zone cards with "updated day" chip, field-quality gauge, NAV line, Stale badge, Season-report Rollup cache evidence; Manual field-status and phase-end; AI job view with version, bumps and reads.
- **Controls:** zone picker over the field's zones, Refresh labels the version it reads, one fixed decimal with units, stale chip carries the day of the last settled value.
- **Feedback:** "Zone B 64.2 (was 71.0). Cache v13. Field quality -0.6. NAV -$420." with stale badge cleared in place.
- **Accessibility:** plain-integer version, icon+word stale, reduced-motion count-up skip, "cache = remembered average" explainer, 360 px stacking.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone mean with acres and weight | partial | partial | no | Zone board columns Acres / Weight / Quality (`field-desk.tsx:764-852`); "field quality is weighted by acres" (`:751`) |
| Acreage-weighted field quality | partial | partial | no | "Per-zone quality · acreage-weighted" bars (`grid-telemetry.tsx:499-528`); zero-acre zones contribute nothing (`field-desk.tsx:956-959`) |
| Settled vs diagnostic quality | partial | partial | no | `qualitySource: 'settled' \| 'last-tick'` and "diagnostic only, not settled" (`grid-telemetry.tsx:702-706`, `protocol.ts:4157-4158`) |
| Cache version | partial | partial | no | "Roll-up cache vN" in Zone board and world identity (`field-desk.tsx:973-979`, `grid-telemetry.tsx:203-208`); `SpatialView.cacheVersion` (`protocol.ts:4243`) |
| Invalidation count and reason | partial | partial | no | "after N invalidation(s) · last: reason" (`field-desk.tsx:976-979`); `cacheBumps` / `lastBumpReason` (`protocol.ts:4245-4246`) |
| Cache entry count | partial | partial | no | "Cache entries" row (`grid-telemetry.tsx:209-211`); `SpatialView.cacheEntries` (`protocol.ts:4244`) |
| Honest "not reported" when cache absent | partial | partial | no | "Roll-up cache freshness: not reported by the observation" (`field-desk.tsx:973-974`) |
| "Updated day" / Stale badge on a value | no | no | no | No updated-day chip; last-close day is per field, not per zone (`grid-telemetry.tsx:452-456`) |
| Refresh control naming its version | no | no | no | No Refresh button; only read-only zone tools (`field-desk.tsx:1013-1019`) |
| Field-quality gauge beside NAV | no | no | no | NAV is in `farm-summary.tsx:224-226`; no co-located gauge/delta |
| Before/after mean + quality + NAV receipt | no | no | no | No post-action receipt retained on the zone card |
| Cache-stats drawer (version, hits, misses, entries) | partial | partial | no | World identity shows version/entries/bumps/reason but no hits/misses (`grid-telemetry.tsx:189-219`) |
| Reader bypass label | no | no | no | No reader inventory is projected |
| Rollup cache evidence card | no | no | no | No cache row in `release-evidence.ts:20-130` or `evidence-card.tsx:739-849` |

## Gaps

- **Freshness is a version, not a date.** The dashboard says "v13 after 2 invalidations" (`field-desk.tsx:973-979`) but never "last updated Day 88"; a stale value cannot carry its settled day because no per-zone updated-day field is published (`SpatialFieldView`, `protocol.ts:4120-4173`).
- **No stale styling rule.** A `last-tick` value is marked "diagnostic only, not settled" (`grid-telemetry.tsx:702-706`) but is not given the dedicated Stale badge with an icon and date the prompt requires; it still sits in the same row as settled values.
- **No Refresh.** Zone tools are action launchers (`field-desk.tsx:1013-1019`); none re-reads a named cache version.
- **Field quality and NAV are on different screens.** Quality is in the Zone/Grid boards; NAV is a one-line farm-summary value (`farm-summary.tsx:224-226`). The prompt's "one moving without the other is obvious" test cannot pass today.
- **No hits/misses.** Hits and misses are the warm-honestly signal; world identity publishes version, entries, bumps and reason only (`grid-telemetry.tsx:189-219`, `protocol.ts:4241-4246`).
- **No bypass concept.** The engine's cache entry point and any direct-aggregate readers are not enumerated in the projection, so the UI cannot label a bypass.
- **No evidence card.** Release evidence covers other guarantees but no rollup/cache row (`release-evidence.ts:20-130`); `EvidenceCard` has no slot (`evidence-card.tsx:757-813`).
- **No glossary entry.** "Cache" and "roll-up" are absent; only "Layer", "Channel" and "Zone strip" are defined (`glossary.ts:974-1002`).
- **AI job view silent.** No cache version or bump event appears in `AIScreen.tsx`.

## Proposed UX

- **Reuse the Zone board, do not add a desk.** Add an "updated Day 88" chip to each zone row and a Stale badge (icon + word + date) that changes the row's accessible name; a stale value is never styled as current. Keep the existing quality bars and weight share (`grid-telemetry.tsx:284-311`, `:499-528`).
- **Refresh control:** a button labelled "Refresh from cache v13" (version in the label, not a tooltip) that is `aria-disabled` with "Refreshing…" while a tick is in flight. It re-reads the zone and clears the stale chip only when a settled value lands.
- **Paired readouts:** place a small field-quality gauge and the NAV line together in a single "What changed" strip; both carry units and a signed delta. This reuses the farm-summary NAV (`farm-summary.tsx:224-226`) without moving it permanently — the strip is the comparison surface.
- **Cache stats drawer:** expand world identity (`grid-telemetry.tsx:189-219`) with hits, misses and entry count, and name the version each read came from. A "bypass note" appears when a reader uses the direct aggregate: "This reader uses the direct aggregate; the cached reader is ...".
- **Preview and receipt:** before commitment, "This harvest changes Zone B; its mean will recompute." After, keep "Zone B 64.2 (was 71.0) — cache v13 — field quality -0.6 — NAV -$420" on the card with the stale badge cleared, plus a link to Rollup cache evidence. No toast-only result.
- **Evidence card:** five rows — invalidation, freshness, weighted field quality, NAV, bypass — each `pass / fail / unavailable`, in the existing `EvidenceDrawer` pattern (`evidence-drawer.tsx:218`).
- **Primary flow:** open Zone board → read version/updated day → take a zone action → read the preview → see the paired quality/NAV deltas → Refresh if stale → open evidence.

## Data and server needs

- Add per-zone `lastUpdatedDay` and an explicit `stale: boolean` to `SpatialFieldView`/zone rows; today only a per-field `lastNightClosed` day exists (`protocol.ts:4138-4141`).
- Publish cache hits and misses alongside `cacheVersion`, `cacheEntries`, `cacheBumps` and `lastBumpReason` (`protocol.ts:4241-4246`).
- Add a `qualitySource` consumer in the report projection and a field-quality delta plus NAV delta for the receipt; NAV currently comes from a separate summary path (`farm-summary.tsx:224-226`).
- Enumerate readers that use the cached entry point versus the direct aggregate; this is server/engine authority and must be published, not inferred.
- Expose `pass / fail / unavailable` verdicts for the five guarantees in the run/season report; none exists today (`release-evidence.ts:20-130`).
- Redaction: none of these values are secret; zone ids can stay in tables, and no seed values appear in cache evidence.

## Accessibility

- The stale badge is icon + word + date and part of the zone row's accessible name; version is a plain integer in text.
- Values use one fixed decimal format with units and tabular figures; both values are written in a delta, not shown as a bare arrow.
- Keyboard path: move through zones → Refresh → open stats drawer → open evidence; focus returns to the originating zone row.
- Reduced motion: no count-up on recomputed mean, version or NAV; the settled value appears directly. "Cache" gets a first-use tooltip ("a remembered average") and a glossary entry beside "Zone strip" (`glossary.ts:995-1002`).
- 360 px: zone cards stack and the version/updated-day chips wrap under the mean; no horizontal overflow. Axe clean with the stats drawer open; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** an average can be remembered and go out of date; a field quality can move without the money changing.
- **Likely misconception:** "The number on the card is always live." The version chip, updated-day chip and Stale badge correct it.
- **First success:** see a zone mean change after a day closes, with quality and NAV moving together in the strip.
- **Teaching order:** zone card → version → updated day/Stale → field quality → NAV → bypass note.
- **Safe practice:** a practice season; nothing about the cache is destructive, and Refresh only re-reads.

## Usability risks

- **A stale mean shown as current** — prevention: Stale badge with its date and no current styling; recovery: Refresh re-reads and clears it.
- **The player blames the crop for an old number** — prevention: updated-day chip; recovery: Refresh.
- **Trust risk: field quality updates but NAV does not** — prevention: paired gauge/line with both deltas; recovery: file a finding from the evidence card.
- **A cache hit hides a change** — prevention: version bump shown on every dirty tick; recovery: label the direct aggregate.
- **Disabled Refresh with no reason** — prevention: "Refreshing…" while a tick is in flight, version chip shows last change; recovery: re-read after the tick.
- **A missing updated day reads as Day 0** — prevention: "updated day not published" occupies the chip; recovery: re-read at the next settled close.

## Emotional experience and pacing

- **Before:** trust in the zone card, softened by a visible version.
- **During:** watching a number re-derive; calm, no urgency.
- **After:** confidence when quality and NAV move together; concern when a stale value almost passed.
- **Peak and ending:** the Stale badge clearing with a new value is the peak; the ending is a ledger that matches the map. Remove doubt about old numbers; no fake urgency on cache bumps.

## Juice and feedback moments

- **Version bumps** (level 1): the chip increments; reduced motion: static; sound: none.
- **Zone mean recomputes** (level 2): the number counts to the settled value; reduced motion: final value; sound: a soft tick, opt-in.
- **NAV updates** (level 2): the ledger line settles beside quality; reduced motion: static; sound: a coin, opt-in.
- **Coherence milestone** (level 2, not 3): a full-day seal when every zone matches — rare and earned, never on routine ticks; reduced motion: static; sound: a quiet chime.

## Open questions

- Should cache hits/misses be visible to students at all, or only in the stats drawer?
- How long may a stale value stay visible before it must be hidden rather than labelled?
- Is a version number meaningful without an explainer, or should the card lead with "updated Day 88"?

## Acceptance criteria

- [ ] A student can read a zone mean, version and updated day without JSON or a tool name.
- [ ] Every dirty tick bumps the version and clears the affected entries.
- [ ] A re-read after a change shows the recomputed mean, not the stale one.
- [ ] The zone card shows when its value was last updated.
- [ ] Field quality is acreage-weighted and NAV reflects the change; both appear together.
- [ ] A reader that bypasses the cache is labelled.
- [ ] Rollup cache evidence rows read pass / fail / unavailable.
- [ ] A stale value is never styled as current and always carries its date.
- [ ] The post-action receipt keeps mean, version, quality delta and NAV delta in place.
- [ ] Refresh names the version it reads and reports why it is disabled.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the stats drawer open.
- [ ] A test exists: change a cell, assert the version bumps and the next read is not the old mean.

## Core dependencies (out of scope)

- Cache invalidation, the zone rollup, per-cell Night close and NAV scoring are engine-owned (`src/farmbench/engine/spatial/parallel/rollup-cache.ts`).
- Cache keys, versioning and the cached-versus-direct reader split are engine-owned; the UI displays the published version and reader labels (`protocol.ts:4241-4246`).
- A cache that fails to invalidate is a core bug; the UI can surface "not recomputed"/"stale" and file a finding, but cannot repair it.
