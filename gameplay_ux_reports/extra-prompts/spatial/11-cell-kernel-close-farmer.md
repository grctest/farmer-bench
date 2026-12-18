# Cell-kernel-close farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Grid telemetry board publishes a bounded Day-close receipt with per-channel means, sensitivity weights, a zero-GDD explanation, a sampled-cell table with per-channel values, a "settled" versus "last tick — diagnostic only" label and the sentence "Quality is the product of each channel mean raised to its weight, not an arithmetic blend" (`src/_astro/src/components/game/grid-telemetry.tsx:682-842`; types at `src/_elysia/app/src/protocol.ts:4086-4113`). The glossary defines day close and the six channels (`src/_astro/src/game/glossary.ts:963-978`). Missing are a per-cell quality layer on the farm map, a "closed once" checksum shown beside the close, two-day comparison pickers, an explicit fresh-accumulator note and a season Day-close evidence row with a real verdict. The arithmetic is legible in a drawer; it is not a field card the player lives with.

## What the prompt asks for

- Grid geometry, per-cell quality channels and the last closed day visible before acting.
- All six channels plus the unweighted thermal fallback accumulated per cell across the day's phases.
- Night close writing quality for every dirty cropped cell exactly once.
- Quality as the product of channel means raised to sensitivities, not an arithmetic blend.
- A zero-GDD March day staying finite through the thermal fallback.
- Accumulators and tick weights resetting after the close so the next day cannot double-count.
- Settlement reading the closed raster, not a diagnostic recomputed from stale samples.
- Closed quality flowing into zone means, field quality and NAV in a fixed-seed year.
- A field card Day close section, per-cell quality layer, receipt, "no heat today" note and season evidence card.
- A channel table with means, weights, contributions and the combination in words.
- A two-day history comparison with day pickers defaulting to today and yesterday.
- Live versus diagnostic labels, a short checksum with details on demand and 360 px/axe support.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Last closed day and quality | yes | yes | no | `src/_astro/src/components/game/grid-telemetry.tsx:682-719` (year, day, quality, closed chunks, checksum); `src/_elysia/app/src/protocol.ts:4138-4141` |
| Six channel means | yes | yes | no | `grid-telemetry.tsx:727-743`; `src/_elysia/app/src/sessions/observation.ts:4759-4785` bounds and rounds the engine receipt |
| Sensitivity weights | yes | partial | no | `grid-telemetry.tsx:736-743`, `826-834`; `src/_elysia/app/src/protocol.ts:4223-4228` |
| Product-in-words explanation | yes | no | no | `grid-telemetry.tsx:815-817`: "Quality is the product of each channel mean raised to its weight, not an arithmetic blend" |
| Zero-GDD / thermal fallback note | yes | no | no | `grid-telemetry.tsx:745-757`; `protocol.ts:4108-4112` (`zeroGdd`, `gddWeight`) |
| Sampled cell inspector | partial | partial | no | `grid-telemetry.tsx:758-814` table of sampled cells with channel values, quality and fallback badge; bounded to `GRID_DAY_CLOSE_SAMPLES` in `observation.ts:4771-4783` |
| Settled vs diagnostic label | yes | no | no | `grid-telemetry.tsx:702-706` prints "(settled from the live day close)" or "(last tick stats — diagnostic only, not settled)" |
| Field checksum | partial | partial | no | `grid-telemetry.tsx:715-717`, `447-451`; no "closed once" label on the close itself |
| Zone means / field quality / NAV chain | partial | no | no | Zone quality from `qDayByZone` (`field-desk.tsx:843-852`, `grid-telemetry.tsx:499-528`); NAV total at `farm-summary.tsx:224-226`; no per-zone quality-to-NAV line |
| Dirty cells closed / left | partial | partial | no | `grid-telemetry.tsx:707-714` shows `closedChunks` and dirty remainder; no per-cell close count |
| Accumulator reset note | no | no | no | Nothing in the projection reports a post-close reset or zeroed tick weights |
| Day comparison pickers | no | no | no | No two-day control; day pickers exist in other domains but not for the close |
| Per-cell quality layer on map | no | no | no | The farm map is field cards (`src/_astro/src/components/game/farm-board.tsx:128-176`); the server publishes sampled cells only (`protocol.ts:4092-4098`) |
| Season evidence row | partial | no | no | `src/_astro/src/game/season-recap.ts:721-742` has a Day close row with pass/diagnostic value, but channel means are "not published" there |

## Gaps

- **No per-cell map layer.** The day-close cell inspector is a table of bounded samples (`grid-telemetry.tsx:758-814`), and the farm map has no cell grid (`farm-board.tsx:128-176`). A player cannot inspect "this cell" on the field.
- **"Closed once" is not stated.** The receipt shows a field checksum (`grid-telemetry.tsx:715-717`) but no per-close checksum or "closed once" wording; the season recap's closed count is a field-level value (`season-recap.ts:721-742`).
- **No reset evidence.** Nothing shows that running-day accumulators and tick weights returned to zero, so a student cannot rule out double-counting from the UI.
- **No two-day comparison.** `grid-telemetry.tsx:682-842` shows only the last close; the prompt's day pickers defaulting to today/yesterday do not exist.
- **Missing cells are not listed.** The receipt says how many cells closed (`grid-telemetry.tsx:761-763`) but does not list cells where the close did not run.
- **The field card has no Day close section.** The receipt lives in the Field desk's grid drawer (`src/_astro/src/components/game/office-dialog.tsx:267`), one layer down from the Guided farm board.
- **Channel values lack units/weights in the cell table.** The header shows raw channel ids (`grid-telemetry.tsx:769-777`); weights appear in a separate paragraph (`736-743`), not beside each value.
- **Evidence verdict is coarse.** `season-recap.ts:11-23` states `reported`/`not reported`; the Day close row uses a pass/diagnostic string (`731`) rather than a real state model.

## Proposed UX

- **Field card Day close section:** last closed day, quality with a word ("fair 0.71"), the six channels as a compact table and an expander into the full receipt. Keep the existing zero-GDD sentence and settled/diagnostic label (`grid-telemetry.tsx:702-706`, `745-757`).
- **Per-cell quality layer:** if the engine publishes cells, a keyboard-navigable grid with an equivalent table; if only samples are published, say "Sampled cells only — full grid not published" rather than drawing a fake grid.
- **Channel table:** channel, mean with unit, weight, contribution and the combination in words; show the product sentence (`grid-telemetry.tsx:815-817`) beside the numbers, not below them.
- **"No heat today" note:** keep the zero-GDD copy and add a first-use link to the glossary entry (`src/_astro/src/game/glossary.ts:963-978`) explaining that the thermal fallback keeps quality finite.
- **Closed-once receipt:** short checksum beside "closed once", full value in a details disclosure with copy; list cells where the close did not run, with a retry at the next phase.
- **Reset note:** "Accumulators and tick weights reset for the next day" shown in the receipt, using the settled seam label already present.
- **History comparison:** two day pickers listing closed days by date, defaulting to today and yesterday, showing channels and quality side by side; a match of two reads is shown as two facts, never merged.
- **Evidence card:** add channel coverage, product contract, fallback, clean-up, live settlement and downstream rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Four close states:** `not closed yet` (before the first Night), `closed once — settled`, `diagnostic only — last tick stats` and `close incomplete — cells listed`. Each is a word plus an icon; a diagnostic value is never styled as settled, matching the existing label at `grid-telemetry.tsx:702-706`.
- **Channel table columns:** channel, mean with unit, weight, contribution and a plain phrase ("water mattered most today"), with the product sentence (`grid-telemetry.tsx:815-817`) directly beneath the table. A channel with no reading reads "unavailable — excluded" and is not drawn as a zero bar.
- **Sample versus full grid:** the cell inspector states "N sampled of M closed cells" in its caption (`grid-telemetry.tsx:758-763`) and offers a table with the same columns; a sample row is never described as the whole field.
- **History comparison:** two day pickers list closed days by date, default to today and yesterday, and show channels side by side; the checksum of each close is copied independently, and a match between two reads is shown as two values, never merged into one.
- **Field card placement:** the Day close section sits one click from the farm board, not behind the Field desk's grid drawer; the drawer remains the expert detail view.
- **AI cockpit:** job detail shows the close call, channel values and quality checksum, read-only and level 0-1. No dusk bell or ceremony in this mode.

## Data and server needs

- Publish the full set of channel values with units and weights per channel, not just means keyed by id (`protocol.ts:4086-4090`, `4223-4228`).
- Publish a per-close checksum and a "closed once" flag for the receipt; the field checksum at `protocol.ts:4137` is a live whole-grid value, not a per-close record.
- Publish the list of cells where the close did not run, or an explicit "not published" reason.
- Publish a post-close reset state (accumulators and tick weights at zero) so the UI can state it.
- Publish closed-day history for two-day comparison; the receipt is only the last close (`protocol.ts:4100-4113`).
- Publish a stable cell-address view so a cell can keep identity across the receipt and a map; sampled cells have `cellIndex` only (`protocol.ts:4092-4098`).
- No personal data is involved; checksums are short with full values in details.

## Accessibility

- Channel values carry units and a bar, and weights are shown as percentages; `QualityBar` is an existing pattern (`grid-telemetry.tsx:290-312`).
- Quality is 0-1 with two decimals and a word; `qualityWord` is already used (`grid-telemetry.tsx:701`).
- Keyboard: expand channels, move between cells and copy the checksum; the receipt is readable as a table without the gauge.
- Reduced motion: numbers settle without a count-up, consistent with `src/_astro/src/styles/global.css:216-235`.
- "Sensitivity" is explained as "how much a channel matters" on first use, linked to the glossary (`glossary.ts:972-978`).
- At 360 px the channel table stacks into one block per channel; current tables use small fixed columns (`grid-telemetry.tsx:758-814`), so the new layout needs reflow.
- Axe-clean with the receipt open; the quality ring's accessible name reads "Quality 0.71, fair", matching visible number and word.

## Player mental model and learnability

- **Prerequisites:** the student knows crops do better in good conditions and that a daily score summarizes them.
- **Likely misconception:** "A cold day means zero quality." The zero-GDD note corrects it: the fallback uses the thermal average (`grid-telemetry.tsx:752-753`).
- **First success:** opening the channel table and spotting the weakest channel.
- **Teaching order:** daily quality, channels, weights, zero-GDD note, evidence card.
- **Safe practice:** a practice season; the close is read-only and cannot be corrupted by the player.

## Usability risks

- **Quality is read as a yield guarantee** - prevention: label it "quality, not yield" and link to the yield explanation; recovery: open the glossary.
- **A zero-GDD day looks broken** - prevention: explicit fallback note (`grid-telemetry.tsx:752-753`); recovery: the explainer.
- **Trust risk: the displayed value comes from a diagnostic while settlement uses another** - prevention: "settled" label on settled values (`grid-telemetry.tsx:702-706`); recovery: the evidence card.
- **The next day double-counts** - prevention: "closed once" checksum and reset note; recovery: the next receipt shows fresh totals.
- **A channel with no reading shows as zero and drags quality down** - prevention: "unavailable" per channel, excluded with a note; recovery: last closed value with its date.
- **The checksum is copied but never shown** - prevention: short checksum beside "closed once"; recovery: details view with the full value.

## Emotional experience and pacing

- **Before:** curiosity at dusk.
- **During:** watching the channels settle; a ledger surface, so level 0-1 in the evidence view and at most level 2 on the field card.
- **After:** understanding why the field scored what it did.
- **Peak and ending:** the zero-GDD save is the peak; the ending is a daily rhythm you trust. Remove mystery numbers.

## Juice and feedback moments

- **Day close** (level 2): six channel bars fold into the quality ring; reduced motion: final ring; sound: a soft dusk bell, opt-in.
- **Zero-GDD fallback** (level 2): a small "no heat" snowflake appears and the ring stays full; reduced motion: static; sound: none.
- **Season milestone** (level 3): a year of closes sealed; reduced motion: static; sound: a quiet chime, opt-in. Earned once, not daily.

## Open questions

- Should students see the six weights or only the resulting quality, with weights on demand?
- How do we explain "product of sensitivities" without math, and does the current sentence land?
- Is a daily close too frequent for feedback, and should ceremony be reserved for weekly or seasonal beats?
- Can the engine publish per-close checksums and full cell values, or only bounded samples?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The day-close receipt shows every channel, its weight and the resulting quality.
- [ ] The combination is the product of channel means raised to sensitivities, shown in words.
- [ ] A zero-GDD day keeps quality finite and explains the thermal fallback.
- [ ] Accumulators reset after the close and the next day does not double-count.
- [ ] Settlement uses the live closed value, labelled, never a diagnostic.
- [ ] Closed quality appears in zone means, field quality and NAV, or says not published.
- [ ] A missing close is listed per cell, or marked not published.
- [ ] Every channel mean and weight is bounded with units, and day pickers list closed days by date with a default.
- [ ] The close's deal (cells to settle, checksum, last closed day) is visible before the phase ends, and the card is the receipt.
- [ ] No channel key, raw accumulator name or checksum field name appears on the card; the combination is written in words.
- [ ] At 360 px there is no horizontal overflow, controls are 44 px and axe is clean with the receipt open.
- [ ] A test names the behaviour: a zero-GDD day closes to a finite quality and the receipt shows the thermal fallback note.

## Core dependencies (out of scope)

- The day-close kernel, its sensitivities and the thermal fallback are engine-owned; the UI displays closed values and never recomputes quality.
- Grid tick accumulation, dirty-bit handling and the reset are engine-owned.
- If the engine publishes only sampled cells, the UI shows samples with that label rather than a full-grid layer.
