# Layer inventory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/14-layer-inventory-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine now declares 18 layers and 6 quality channels with units (`layers.ts:40-59`, `:75-94`), the observation publishes a per-name registry with status plus per-field min/mean/max and a labelled checksum (`observation.ts:3810-3830`, `:4024-4061`), and the Field desk's Layers section renders them with a display-only toggle (`grid-telemetry.tsx:672-773`); but the toggle only underlines the row - the SVG map still draws crop fills (`farm-board.tsx:208-216`) - and the snapshot "layers included" detail and the per-guarantee Layer evidence card are absent (`RunDetail.tsx:162-167`; `season-recap.ts:713-727` has a single row).

## What the prompt asks for

- The Layers drawer lists every declared layer and quality channel before the player acts.
- Each row carries a name, unit, value range, last change and a status: advanced, seed only or unavailable.
- The six quality channels show their sensitivity weights; channel means are honest about what is persisted.
- A checksum row is labelled as covering all layers, not just moisture.
- Toggling a layer is display-only and the map shows that layer.
- A change preview names the layers an action will touch and those it will not.
- After commitment: the checksum moves and a snapshot restore report names every restored layer.
- A seed-value layer, a never-advanced layer and a missing layer are labelled, never shown as zero.
- The LOD memory estimate's extra arrays are reconciled with the real inventory as a deliberate divergence.
- A snapshot's "layers included" detail shows a check per layer; the Season report has a Layer evidence card with pass, fail or unavailable for allocation, advancement, hashing, persistence, estimate and live callers.
- Surfaces: the Farm map's Layers drawer, the field card, the snapshot detail, the Season report card, the Manual grid-status read and the AI job view.
- Accessibility: plain names with units, colour paired with numbers, keyboard list/toggle/read, optional cross-fade, "layer" taught on first use, a copyable grouped checksum.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Layer and channel inventory listed | partial | no | no | The Layers section lists declared names with units (`grid-telemetry.tsx:693-746`) from `SpatialView.layers` (`protocol.ts:3511-3512`), but only inside Farm Office > Fields (`office-dialog.tsx:255`; `field-desk.tsx:1236-1240`) and only once a live grid exists - `spatialView` returns undefined with no fields (`observation.ts:4018`). `get_grid_status` never lists layers (`tools/registry/grid.ts:97-120`). |
| Value and unit per layer per field | partial | no | no | One row per name with min/mean/max (`grid-telemetry.tsx:725-731`) from `layerRangesFor` using `fieldMean` and `layerExtent` (`observation.ts:3810-3830`; `layers.ts:127-137`, `:301-307`). Manual publishes only moisture means (`tools/registry/grid.ts:101-102`). |
| Status per layer (advanced / seed only / unavailable) | partial | no | no | `SpatialLayerView.status` is typed `'advanced' \| 'seed only'` only (`protocol.ts:3416-3420`); the drawer prints nothing for advanced and "seed only" otherwise (`grid-telemetry.tsx:732-736`). No unavailable state or reason exists. |
| Toggle a layer on the map | no | no | no | `shownLayer` is used only for `aria-pressed` and the underline (`grid-telemetry.tsx:297`, `:712-715`); `FarmBoard` takes fields, herds and buildings, no layer (`farm-board.tsx:127-143`), and the map rect is filled by crop (`farm-board.tsx:208-216`). |
| Checksum labelled as covering all layers | partial | partial | no | Server label: "all 18 named layers + 6 quality channels, plus both tick weights, the six running-day accumulators and the closed cells" (`observation.ts:4032-4037`), rendered at `grid-telemetry.tsx:753-759`. Manual sees `liveChecksum` unlabelled in `get_grid_status` (`tools/registry/grid.ts:100`). The hash itself covers every layer and accumulator (`grid-tick.ts:253-276`). |
| Compare checksum before/after | no | no | no | No stored previous hash anywhere in `grid-telemetry.tsx`; `shortHash` shows 12 characters with no copy or full value (`lib/format.ts:45-47`). |
| Change preview names layers touched | no | no | no | Preview lists only top-level `FarmState` keys (`dry-run.ts:38-45`; `manager.ts:793-808`), rendered as "Would change: ..." (`action-dialog.tsx:268-274`). |
| Snapshot layer inventory detail | no | no | no | Run detail shows a count only (`RunDetail.tsx:162-167`; `protocol.ts:168-171`; `routes/runs.ts:427-436`). `get_grid_status` returns per-layer snapshot rows with delta checksum and dirty chunks (`tools/registry/grid.ts:231-240`) but no client renders them as a check list; the drawer says snapshots need a run store (`grid-telemetry.tsx:775-778`). |
| LOD estimate divergence explained | partial | partial | no | The drawer prints the counted arrays and "a deliberate divergence, not an error" (`grid-telemetry.tsx:760-763`) from `GRID_ESTIMATE_LAYERS` (`grid-tick.ts:153-154`); the parity numbers in `lodEstimateParityNote` (`lod.ts:142-158`) are never projected - only `estMB` (`tools/registry/grid.ts:109-112`). |
| Channel means and weights | partial | no | no | Weights show as "w 25%" from `DEFAULT_SENSITIVITIES` (`kernels.ts:313-320`; `observation.ts:4055-4059`); channel means are not persisted - `runningDayQ` is reset at the close (`grid-tick.ts:1048-1053`) and the drawer says so (`grid-telemetry.tsx:536-547`). |
| Layer evidence card (pass/fail/unavailable) | partial | no | no | The Season recap's Spatial evidence section (`season-recap.tsx:114-121`) has one Layer inventory row - name count, checksum and the estimate sentence - with state "reported", not pass/fail per guarantee (`season-recap.ts:713-727`). |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- **The drawer is not on the map.** The prompt puts the Layers drawer on the Farm map; the only implementation is a Layers block inside the Grid telemetry card on the Farm Office > Fields desk (`field-desk.tsx:1236-1240`), two navigations from the map.
- **The toggle does nothing visual on the map.** The row highlight is the whole effect (`grid-telemetry.tsx:712-721`); no layer prop reaches the map (`farm-board.tsx:127-143`), so the cross-fade the prompt asks for cannot happen.
- **No "unavailable" status and no dead-layer detection.** The protocol union has two members (`protocol.ts:3420`) and the status is a static membership test of `DEFAULT_ADVANCED_LAYERS` (`observation.ts:4043-4045`; `layers.ts:103-114`), not this season's actual advancement.
- **The same raster gets two statuses.** `qWater` is listed as a layer (`channel: false`, "seed only") and `water` as a channel ("advanced"), yet both describe the same raster (`observation.ts:4038-4054`, `:4055-4058`; `protocol.ts:3485-3489`), and the q rasters only advance under the reserved-kernel seam (`grid-tick.ts:935-948`; `run-config.ts:307-309`).
- **"Advanced" is invisible.** Because the drawer prints nothing for advanced, a player cannot distinguish "advanced" from "status not published" (`grid-telemetry.tsx:732-736`).
- **The checksum is not auditable.** It is truncated, uncopyable and has no before/after (`grid-telemetry.tsx:753-759`); no clipboard call exists in this component.
- **The inventory vanishes without a live grid.** All 24 declared names are static engine data, yet `spatialView` returns undefined when no field has a grid entry (`observation.ts:4018`), so a new player sees no inventory at all.
- **No layer-aware preview.** The action preview can at best say "fields" (`dry-run.ts:38-45`), never "nutrient and spray; moisture unchanged".
- **No snapshot detail or restore report in the client.** The per-layer rows exist server-side (`tools/registry/grid.ts:231-240`) but are only reachable as raw tool text in the inbox (`inbox-card.tsx:132-144`).
- **The evidence row stops short of the prompt's card.** Allocation, advancement, hashing, persistence, estimate and live callers are not separate rows (`season-recap.ts:713-727`).
- **"Last changed" is absent** from every layer row (`grid-telemetry.tsx:725-740`).

## Proposed UX

- **Move the Layers block into a map drawer.** A stacked-layer glyph in the Farm map header (`farm-board.tsx:156-163` area) opens a right-hand sheet; the Field desk keeps a compact "Layers" summary that deep-links to it. One component, two entry points, so the Field desk does not lose its inventory.
- **Group and row design.** Three collapsible groups - Soil and water, Growth and stress, Quality channels - mirroring `layerGroups` (`grid-telemetry.tsx:205-250`); each row: name, unit, mean, a min-max band, a status chip ("advanced" / "seed only" / "unavailable · reason") and "last changed day N" once the engine publishes it. One row expands at a time.
- **The toggle becomes real, or it is renamed.** Preferred: the drawer's selected layer flows to `FarmBoard` as a fill key, with a legend "Showing moisture (mm) · display only - the farm is unchanged", and a "Crop view" reset. Until the map can take it, rename the control "Highlight" so it stops implying a map change.
- **Checksum footer.** The full grouped hash (`7d2e 91ac …`), a copy button, and "Compare" which pins the current value and shows the delta after the next turn, labelled "covers all layers + channels".
- **Dead and seed layers get a reason.** "Declared, seed only - this season's tick did not advance it" and "Unavailable on this field - <reason>", never a bare zero.
- **Snapshot detail in the run view.** The existing Grid records count expands into a per-field, per-layer list: layer name, included check, delta checksum, dirty chunk count, archive checksum (`tools/registry/grid.ts:231-240`).
- **Layer evidence card.** Rows for allocation (24 of 24 names), advancement, hashing, persistence, estimate versus allocation and live callers, each pass, fail or unavailable, with the estimate row explaining the 29-array count.
- **Primary flow:** open the map -> Layers glyph -> scan groups -> highlight spray -> run a spray -> read "Layers touched: spray deposit, damage; moisture unchanged" in the preview -> confirm -> checksum ticks -> snapshot -> restore -> per-layer checks -> evidence card.

## Data and server needs

- Keep `SpatialView.layers` published even when no grid exists - it is static engine metadata (`observation.ts:4018` returns early today).
- Add `unavailable` (with reason) to `SpatialLayerView.status` (`protocol.ts:3420`) from a per-field, per-season advancement source rather than `DEFAULT_ADVANCED_LAYERS` (`observation.ts:4043-4045`).
- Publish `lodEstimateParityNote` fields (`lod.ts:142-158`) beside `estimateLayers`/`namedLayers` (`protocol.ts:3521-3523`).
- Add a "layers touched" list to the preview payload derived from the tool's own changed sections (`dry-run.ts:38-45`; `protocol.ts:4001-4013`).
- Project snapshot layer rows and the archive checksum into the run detail (`protocol.ts:168-171`; `routes/runs.ts:427-436`).
- Persist channel means if the drawer is to show them; today they are reset at Night (`grid-tick.ts:1048-1053`).
- Do not redact layer values - they are aggregates, never seeds.

## Accessibility

- Every row is a button, so keyboard toggle already works (`grid-telemetry.tsx:710-722`); add roving arrow keys and Escape-to-close for the drawer, reusing the office focus trap (`office-dialog.tsx:563`).
- The range is text-backed (`mean (min-max)`) so colour is never the only scale (`grid-telemetry.tsx:729-731`); keep that when the band bar is added.
- Units are always printed; normalise the two spellings - `x label` (`layers.ts:85`) versus `× label` (`grid-telemetry.tsx:198`).
- Truncated names need a title or wrap; today the button's title is the display-only note, not the layer name (`grid-telemetry.tsx:712-713`).
- Reduced motion is already global (`global.css:216-232`); the cross-fade must fall back to an instant swap.
- The checksum needs a full-value, grouped, copyable form; 12 characters plus an ellipsis is not copyable (`lib/format.ts:45-47`).
- "Layer" is already in the glossary (`glossary.ts:979-985`); link the drawer's heading to it.

## Player mental model and learnability

- **Prerequisites:** a map cell can hold several kinds of data, and a number without a unit is not a value.
- **Likely misconception:** "Moisture is the whole map." The eleven soil and growth layers plus six channels correct it only if they are visible from the map, not buried in a desk tab.
- **First success:** highlighting spray and seeing its mean and band beside moisture's - two layers, one field, no action.
- **Teaching order:** moisture -> nutrients -> spray and stress -> quality channels with weights -> checksum -> snapshot.
- **Safe practice:** the toggle is explicitly "Display only - this does not change the farm" (`grid-telemetry.tsx:747-752`), and a practice season plus the original snapshot makes a restore reversible.

## Usability risks

- **A seed-only layer is assumed live** - prevention: the status chip with its reason, plus the "advanced" chip so absence means nothing; recovery: the evidence card links the row to its source.
- **Trust risk: the checksum is unchanged after a visible edit** - prevention: the before/after comparison and the "layers touched" preview; recovery: "File a finding" with the pinned hashes.
- **A snapshot is missing a layer** - prevention: the snapshot detail's per-layer check; recovery: the restore is blocked and the original kept - the engine already throws before the store is written (`io.ts:124-136`, `:153-158`; `grid-tick.ts:1489-1529`).
- **24 rows overwhelm a beginner** - prevention: groups collapsed except Soil and water, search, one expanded row; recovery: the crop-view reset.
- **The same name appears twice with different statuses** - prevention: merge the q layer and channel rows into one row with weight; recovery: a footnote naming the shared raster.

## Emotional experience and pacing

- **Before:** curiosity - "what is actually in the map?" The glyph on the map, not a hidden tab, is what invites it.
- **During:** exploring - each toggle should answer on the map immediately, which is exactly what is missing today.
- **After:** confidence - "the checksum covers everything I can see, and the snapshot restores it".
- **Peak and ending:** the snapshot restore checking layers off one by one is the peak; the ending is an auditable inventory. Remove the idea that the map is just moisture.

## Juice and feedback moments

- **Layer highlighted** (level 1): the map cross-fades to the layer and the legend updates; reduced motion: instant swap; sound: none.
- **Checksum ticks** (level 1): the grouped hash settles with a one-frame highlight and the "Compare" delta appears; reduced motion: static; sound: none.
- **Snapshot restore** (level 2): layer rows check off in sequence with a soft click per layer, opt-in; reduced motion: the completed list appears at once.

## Open questions

- Which layer do students reach for first - and should the drawer open on it rather than on moisture?
- Is a checksum meaningful to a student, or is it operator trust furniture that should live only in evidence?
- Should channel weights be visible in Guided Farm, or does "w 25%" read as a yield multiplier the player can tune?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Layers drawer opens from the Farm map and lists every declared layer and quality channel with a value, unit and status.
- [ ] Toggling a layer changes the map fill (or the control is honestly renamed "Highlight").
- [ ] Changing a non-moisture layer changes the drawer's checksum and the preview names the touched layers.
- [ ] A snapshot round-trip shows a per-layer check and a restore report.
- [ ] A seed-only, never-advanced or unavailable layer is labelled with a reason, never as zero.
- [ ] The LOD estimate's extra arrays are explained in one sentence with the parity numbers.
- [ ] Evidence rows are pass, fail or unavailable - one row per guarantee.

## Core dependencies (out of scope)

- Layer names, units, quality channels, allocation, advancement and hashing are engine-owned (`layers.ts:40-94`; `grid-tick.ts:253-276`, `:935-948`).
- Per-field, per-season layer status requires an engine source; the UI can only display it (`observation.ts:4043-4045`).
- Snapshot persistence and restore verification are engine-owned (`io.ts:83-122`; `grid-tick.ts:1465-1529`).
- Channel means must be persisted by the Night close before any UI can show them (`grid-tick.ts:1048-1053`).
- The map's per-cell raster rendering is a frontend concern, but the layer source data is engine-owned; the UI never allocates layers itself.
