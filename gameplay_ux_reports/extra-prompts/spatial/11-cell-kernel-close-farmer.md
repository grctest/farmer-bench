# Cell-kernel-close farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Night close is a real per-cell kernel with a zero-GDD thermal fallback and accumulator reset (`kernels.ts:240-335`, `grid-tick.ts:1310-1497`), and the Field desk's Grid telemetry renders a bounded day-close receipt with channel means, a fallback note and a sampled cell table (`grid-telemetry.tsx:681-842`), but there is no history compare, no dusk preview, no close checksum and no evidence card beyond one season row.

## What the prompt asks for

- Grid geometry, per-cell quality channels and the last closed day visible before the player acts.
- The day's phases accumulating all six channels plus the unweighted thermal fallback per cell.
- The Night close writing quality for every dirty cropped cell exactly once.
- Quality as the product of channel means raised to their sensitivities, written in words, not an arithmetic blend.
- A zero-GDD March day staying finite through the thermal fallback, with the reason shown.
- Accumulators and tick weights reset after the close so the next day cannot double-count.
- Settlement reading the closed raster, not a diagnostic recomputed from stale samples.
- The closed quality reaching zone means, field quality and NAV in a fixed-seed year.
- A day-close receipt with channels, weights, the resulting quality and a "closed once" checksum.
- A cell inspector, two-day comparison with day pickers, and a Season report Day close evidence card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Geometry, channels and last closed day before acting | partial | partial | no | Grid drawer shows cell size, rasters, layer groups and last close (`grid-telemetry.tsx:376-461`, `:681-719`); it is inside Office > Fields, not before an action |
| All six channels feed the day | yes | yes | yes | `accumulateQualityTick` sums six channels plus `thermalUnweighted` and weights (`kernels.ts:240-261`) |
| Close once per dirty cropped cell | partial | partial | no | `closeNightChunks` walks dirty chunks and clears each (`grid-tick.ts:1407-1458`); the UI shows `closedChunks` and leftover dirty chunks (`grid-telemetry.tsx:706-713`) but no per-cell missing list |
| Quality is the product of means^weights | partial | partial | no | `closeDayCell` enforces the product and a sensitivity sum of 1 (`kernels.ts:297-325`); the UI prints one sentence (`grid-telemetry.tsx:814-817`) and weights separately (`:726-743`) |
| Zero-GDD day stays finite and explains | yes | yes | partial | Fallback in `qualityChannelMean`/`thermalFallbackUsed` (`kernels.ts:268-287`) and the receipt's `zeroGdd` note (`grid-telemetry.tsx:744-756`) |
| Reset so the next day cannot double-count | partial | partial | no | The engine zeroes six accumulators, both weights and the thermal arrays (`grid-tick.ts:1447-1456`); no reset note or close checksum is shown |
| Settlement reads the live value, labelled | partial | partial | no | `qualitySource` prints "settled from the live day close" or "last tick stats - diagnostic only" (`grid-telemetry.tsx:701-705`; projection `observation.ts:4175-4197`) |
| Quality reaches zone means, field quality and NAV | partial | partial | no | Zone means are shown (`grid-telemetry.tsx:498-527`) and field `qDay` (`:698-700`); the NAV desk has no quality linkage |
| Day-close receipt with checksum | partial | partial | no | Channels, quality and a checksum are shown, but the checksum is the grid checksum (`grid-telemetry.tsx:714-716`, `protocol.ts:3661`), not a close receipt checksum |
| Cell inspector | partial | partial | no | A table of at most three sampled cells (`grid-telemetry.tsx:757-813`; `GRID_DAY_CLOSE_SAMPLES = 3`, `grid-tick.ts:171`); no cell can be chosen |
| Compare two days | no | no | no | No history or day picker exists |
| Dusk preview before the phase ends | no | no | no | No preview of cells to settle or checksum |
| Season report Day close evidence card | partial | partial | no | One `Day close` row in the spatial recap (`season-recap.ts:687-706`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read or one evidence row counts as partial); no = nothing in that mode.

## Gaps

- No history. The receipt shows only the last close (`entry.lastDayClose`, `observation.ts:4161-4163`); there is no day picker, no side-by-side compare and no trend.
- No dusk preview. The phase advance has no "240 cropped cells will settle; checksum X" moment before the Night close runs.
- The receipt carries means but not weights: weights come from a separate `SpatialView.qualityChannels` projection (`protocol.ts:3746-3752`, `:3781-3782`), and the drawer prints "weights not reported" when it is absent (`grid-telemetry.tsx:735-737`). A channel mean and its weight can therefore be read from two different sources.
- No close checksum. The "closed once" guarantee has no visible token: the displayed checksum is the field grid checksum (`grid-telemetry.tsx:714-716`), so two different closes cannot be told apart.
- The "Cell inspector" is three arbitrary sampled cells, not an inspector: there is no selection, no per-cell navigation and no link to the map (`grid-telemetry.tsx:757-813`).
- Channel means print as bare numbers (`grid-telemetry.tsx:726-743`) with no unit and no contribution; `layerUnit` maps `q*` to `0-1` but the receipt does not use it (`grid-telemetry.tsx:222-233`).
- No missing-close list. The drawer can show "N dirty chunk(s) left" (`grid-telemetry.tsx:709-713`) but not which cells failed to close.
- No "quality is not yield" statement; `qualityWord` gives a word only (`format.ts:10-14`).
- The zero-GDD explanation appears only when a receipt exists; otherwise the card says "not reported until a Night close publishes it" (`grid-telemetry.tsx:835-839`).
- The season recap can report `diagnostic only` when some field values are last-tick stats (`season-recap.ts:696-704`), but nothing on the game HUD distinguishes them.
- NAV has no quality linkage: `AdvisoryLedgerCard` discusses NAV residual without the closed quality (`integrity-desk.tsx:1004-1024`).

## Proposed UX

- **Day-close card (Field desk, first card under the grid):** a header "Day 88 closed · 240 cells", a quality ring with the word ("fair 0.71"), a `settled` or `diagnostic only` chip, and the close checksum grouped as `9f2a · 4c1e`.
- **Channel table:** channel name in plain words, mean as `0.80` on a 0-1 bar, weight as a percentage, and contribution as `0.80^20%`. A footer sentence: "Quality is the product of each channel mean raised to its weight, not an average." A small fold graphic shows the six bars converging into the ring.
- **Zero-GDD note:** a snowflake chip, "No growing degree days today. Quality uses the unweighted thermal average, so it stays finite."
- **Cell inspector:** click a cell on the quality layer to pin it; the card shows that cell's six channel values, its quality and a `fallback` chip. The sampled table stays as a labelled fallback when no cell is pinned.
- **History compare:** two day pickers listing closed days by date (defaults today and yesterday) and two columns of channels and quality.
- **Dusk preview:** in the advance-phase confirmation, "The day closes at dusk; 240 cropped cells will settle. Checksum to be written: 9f2a · 4c1e." with `Close the day` and `Keep working`.
- **Season report Day close evidence card:** rows `Channel coverage`, `Product contract`, `Fallback`, `Clean-up`, `Live settlement`, `Downstream (zone/field/NAV)`, each pass, fail or unavailable.
- **Primary flow:** the card shows yesterday's close -> the player inspects the weakest channel -> takes an action with a preview -> dusk preview names the cells -> the receipt lands -> tomorrow's card shows fresh totals.

## Data and server needs

- Extend `SpatialDayCloseView` (`protocol.ts:3629-3637`) with the sensitivity weights per channel, a close checksum, the per-channel contribution, and the list of cropped cells that did not close. The engine already has the receipt (`grid-tick.ts:1475-1488`).
- Publish a bounded close history (say the last 14 closes) or a route to fetch one prior close by day, so the compare view can read two receipts without recomputing.
- Add a `duskPreview` projection: `{ day, croppedCells, lastClosedDay, checksumToWrite, thermalFallbackExpected }`.
- Project the zone-mean and field-quality chain, and one NAV linkage line, from `qDayRollup` and `zoneGrowingLines` (`grid-tick.ts:1469`; `zone-observability.ts:137-247`).
- Keep `qualitySource` (`protocol.ts:3681-3682`) as the single settled/diagnostic label everywhere the number appears.
- The UI displays closed values and never recomputes quality (`kernels.ts:297-325` is the only implementation).

## Accessibility

- Channel values carry units and a bar, and weights are shown as percentages.
- Quality is 0 to 1 with two decimals and a word; the ring's accessible name is "Quality 0.71, fair".
- Keyboard: expand the channels, pin a cell, move between cells, copy the checksum.
- Reduced motion: numbers settle without a count-up, and the fold graphic is static.
- "Sensitivity" is explained on first use as "how much a channel matters".
- At 360 px the channel table stacks into one block per channel with no horizontal overflow; expand and copy controls are 44 px.
- Axe-clean with the receipt open; the day pickers have labels and defaults.

## Player mental model and learnability

- **Prerequisites:** the student knows crops do better in good conditions and that a daily score summarizes them.
- **Likely misconception:** "A cold day means zero quality." The zero-GDD note corrects it: the fallback uses the thermal average.
- **First success:** opening the channel table and spotting the weakest channel.
- **Teaching order:** daily quality, channels, weights, the zero-GDD note, the evidence card.
- **Safe practice:** a practice season; the close is read-only.

## Usability risks

- **Quality is read as a yield guarantee** - prevention: "quality, not yield" beside the ring; recovery: a link to the yield explanation.
- **A zero-GDD day looks broken** - prevention: the explicit fallback note; recovery: the explainer.
- **Trust risk: the displayed value is diagnostic while settlement uses another** - prevention: one live label on every appearance; recovery: the evidence card.
- **The next day double-counts** - prevention: a close checksum and a reset note; recovery: the next receipt shows fresh totals.
- **A channel with no reading shows as zero and drags quality down** - prevention: `unavailable` per channel, excluded with a note; recovery: the last closed value with its date.
- **Two closes look identical because no checksum is shown** - prevention: the short checksum beside "closed once"; recovery: the details view with the full value.

## Emotional experience and pacing

- **Before:** curiosity at dusk.
- **During:** watching the channels settle into one number.
- **After:** understanding why the field scored what it did.
- **Peak and ending:** the zero-GDD save is the peak; the ending is a daily rhythm you trust. Remove mystery numbers.

## Juice and feedback moments

- **Day close** (level 2): the six channel bars fold into the quality ring; reduced motion: final ring; sound: a soft dusk bell, opt-in.
- **Zero-GDD fallback** (level 2): a small "no heat" snowflake appears and the ring stays full; reduced motion: static; sound: none.
- **Season milestone** (level 3): a year of closes sealed; reduced motion: static; sound: a quiet chime.

## Open questions

- Should students see the six weights or only the resulting quality?
- How do we explain "product of sensitivities" without math?
- Is a daily close too frequent for feedback?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The day-close receipt shows every channel, its weight and the resulting quality.
- [ ] The combination is the product of channel means raised to the sensitivities, shown in words.
- [ ] A zero-GDD day keeps quality finite and explains the thermal fallback.
- [ ] Accumulators reset after the close and the next day does not double-count.
- [ ] Settlement uses the live closed value, labelled, never a diagnostic.
- [ ] The closed quality appears in zone means, field quality and NAV.
- [ ] A missing close is listed per cell.
- [ ] Every channel mean and weight is a bounded number with units, and the day pickers list closed days by date with a default.
- [ ] The close's deal (cells to settle, checksum, last closed day) is visible before the phase ends, and the day-close card is the receipt.
- [ ] No channel key, raw accumulator name or checksum field name appears on the card; the combination is written in words.
- [ ] At 360 px there is no horizontal overflow, controls are 44 px, and axe is clean with the receipt open.
- [ ] A test names the behaviour: a zero-GDD day closes to a finite quality and the receipt shows the thermal fallback note.

## Core dependencies (out of scope)

- The day-close kernel, its sensitivities and the thermal fallback are engine-owned (`spatial/kernels.ts`, `spatial/grid-tick.ts`).
- Grid tick accumulation and dirty-bit handling are engine-owned.
- The NAV linkage is engine/scoring-owned; the UI can display a published line but cannot derive it.
- The UI displays closed values and never recomputes quality itself.
