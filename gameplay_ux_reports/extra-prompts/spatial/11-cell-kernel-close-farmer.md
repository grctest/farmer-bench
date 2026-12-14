# Cell-kernel-close farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the Night close runs per cell with six weighted channels, a thermal fallback and a full accumulator reset, but the dashboard shows no day-close receipt, no channel table, no cell inspector and no zero-GDD explanation; a student can only see `fieldQDay` as an unlabelled number inside raw `get_grid_status` details.

## What the prompt asks for

- A field card Day close section with the last closed day, the quality and an expandable channel summary.
- A day-close receipt: six channel means, their weights, the resulting quality and a `closed once` checksum.
- A channel table that writes the combination in words ("quality is the product of each channel raised to its weight").
- A zero-GDD note: "No growing degree days today. Quality uses the unweighted thermal average, so it stays finite."
- A cell inspector showing the six channel values and the closed quality for one cell.
- A live-versus-diagnostic label: "Settled from the live day close" or "Diagnostic only - not settled".
- A Season report Day close evidence card for channel coverage, the product contract, the fallback, clean-up, live settlement and downstream reach.
- A per-cell list when the close did not run, and an unavailable state that keeps the last closed value with its date.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day-close card with cells, quality, checksum | partial | partial | no | `get_grid_status` returns `lod.fieldQDay` and `qDayByZone` (`grid.ts:117`), rendered as raw key/values in `journal-panel.tsx` details |
| Channel table with means and weights | no | no | no | `QUALITY_CHANNELS` (`layers.ts:27`) and `DEFAULT_SENSITIVITIES` (`kernels.ts:313`) exist only in the engine |
| Zero-GDD fallback note | no | no | no | `closeDayCell` falls back at `kernels.ts:271`; the glossary explains GDD (`glossary.ts:43`) but not the fallback |
| Cell inspector | no | no | no | The map (`farm-board.tsx:118`) has no cells and no quality layer |
| Live versus diagnostic label | no | no | no | No surface distinguishes the settled `qDay` from a recomputed diagnostic |
| Day close evidence card | no | no | no | `SeasonRecap` has money and score sections only (`season-recap.ts:295`) |
| Missing close listed per cell | no | no | no | `closeNightChunks` (`grid-tick.ts:959`) closes dirty chunks; no UI lists misses |
| Quality reaches zone means, field and NAV | partial | partial | partial | NAV is in the HUD (`view-model.ts:284`), Play's NAV badge (`PlayScreen.tsx:463`) and the RunDetail score breakdown (`RunDetail.tsx:216`); the recap's Growing crops row (`season-recap.ts:159`) is estimated; zone means are never shown |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read reachable from More tools counts as partial); no = nothing in that mode.

## Gaps

- `src/_astro/src/game/feedback.ts:13` `FarmDelta` tracks cash, messages, alerts, deadlines, day and phase - no quality - so `DayRecapDialog` cannot mention the close that just happened at Night.
- `src/_astro/src/game/season-recap.ts:159` shows an estimated Growing crops value but never the quality factor behind it; a student cannot connect the closed quality to NAV.
- `src/farmbench/tools/registry/grid.ts:117` publishes `fieldQDay` and `qDayByZone`, but the only renderer is the generic details list in the journal; there is no ring, bar or word.
- No component exposes the six channels: not the field desk (`field-desk.tsx:160` hints only scalar record keys), not the crop desk, not the season recap.
- `thermalUnweighted` and `thermalCount` (`grid-tick.ts:178`) are persisted in snapshots but never surfaced, so the zero-GDD rescue cannot be shown.
- The reset that prevents double counting (`grid-tick.ts:1056`) has no visible `closed once` checksum or "fresh totals" confirmation.
- `src/_astro/src/game/glossary.ts` has no "sensitivity", "day close" or "quality channel" entry.
- No evidence card host exists in the Guided Farm; the AI cockpit's RunDetail shows only grid record counts (`RunDetail.tsx:160`).

## Proposed UX

- **Field card Day close section:** a compact header "Day 88 closed" with a quality ring and the word-plus-number `fair 0.71`, the cells closed, and a checksum prefix. Expanding reveals the channel table. If no day has closed, the section says "No close yet - the day closes at Night."
- **Channel table:** one row per channel with a bar, the mean, the weight as a percentage and the contribution. Below it, in words: "Quality multiplies each channel raised to its weight - a weak channel drags the whole day down more than a strong one lifts it."
- **Zero-GDD note:** when the fallback fired, a snowflake chip beside the ring: "No growing degree days today. Quality uses the unweighted thermal average, so it stays finite."
- **Cell inspector:** with a quality layer on the map, clicking a cell opens a small drawer with the six channel values, the closed quality and the label `Settled from the live day close`.
- **Diagnostic label:** any value recomputed outside the close is shown greyed with `Diagnostic only - not settled` and never replaces the settled ring.
- **Missing close list:** if the close skipped cells, the receipt lists "3 cells did not close" with cell coordinates and a `Retry at next phase` hint.
- **Evidence card:** rows for Channel coverage, Product contract, Thermal fallback, Clean-up, Live settlement and Downstream (zone means, field quality, NAV), each `pass`, `fail` or `unavailable`.
- **Primary flow:** play the day -> Night closes -> the day recap names the close -> open the receipt -> read the weakest channel -> plan tomorrow around it.

## Data and server needs

- Add a `dayClose` projection to `TurnContext`: `{ day, closedCells, meanQuality, checksum, channels: [{ id, label, mean, weight, contribution }], thermalFallback, gddToday, basis: 'live'|'diagnostic', missingCells }`, sourced from the `closeNightChunks` return (`grid-tick.ts:959`) and the entry accumulators.
- Keep the per-cell quality layer behind a paginated read (25 cells per page, like `get_grid_status`): `{ cellIndex, row, col, channels, qDay }`; never ship the full raster.
- Publish `fieldQuality` and `zoneQuality` in the field projection so zone means and field quality are visible without a tool call.
- Add `qualityFactor` beside the Growing crops row in the score view so the recap can show "Growing crops 42,100 (quality 0.71)".
- Reuse the snapshot record's `qDay` and thermal arrays (`grid-tick.ts:1446`) for the cell inspector; the UI never recomputes quality.
- Add the evidence rows to the season report route or compose them from the receipt.

## Accessibility

- Channel values carry units and a bar; weights are percentages.
- Quality is 0 to 1 with two decimals plus a word, never a bare colour ring.
- Keyboard: expand the channels, move between cells, copy the checksum.
- Reduced motion: numbers settle without a count-up and the ring appears final.
- "Sensitivity" is explained on first use as "how much a channel matters" through the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows crops do better in good conditions and that a daily score summarizes them.
- **Likely misconception:** "A cold day means zero quality." The zero-GDD note corrects it: the fallback uses the thermal average.
- **First success:** opening the channel table and spotting the weakest channel.
- **Teaching order:** daily quality, channels, weights, the zero-GDD note, the evidence card.
- **Safe practice:** a practice season; the close is read-only and the receipt can be reopened any time.

## Usability risks

- **Quality is read as a yield guarantee** - prevention: label it "quality, not yield"; recovery: a link to the yield explanation.
- **A zero-GDD day looks broken** - prevention: the explicit fallback note; recovery: the explainer in the receipt.
- **Trust risk: the displayed value comes from a diagnostic while settlement uses another** - prevention: a `live` label on every settled value; recovery: the evidence card's Live settlement row.
- **The next day double-counts** - prevention: the `closed once` checksum and a "totals reset" note; recovery: the next receipt shows fresh totals.

## Emotional experience and pacing

- **Before:** curiosity at dusk.
- **During:** watching the channels settle and the ring resolve.
- **After:** understanding why the field scored what it did.
- **Peak and ending:** the zero-GDD save is the peak; the ending is a daily rhythm you trust. Remove mystery numbers.

## Juice and feedback moments

- **Day close** (level 2): the six channel bars fold into the quality ring; reduced motion: final ring only; sound: a soft dusk bell, opt-in.
- **Zero-GDD fallback** (level 2): a small snowflake appears and the ring stays full; reduced motion: static; sound: none.
- **Season milestone** (level 3): a year of closes sealed; reduced motion: static seal; sound: a quiet chime, opt-in.

## Open questions

- Should students see the six weights, or only the resulting quality and the weakest channel?
- How do we explain "product of sensitivities" without math?
- Is a daily close too frequent for feedback, or is it the right rhythm for a farming game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The day-close receipt shows every channel, its weight and the resulting quality.
- [ ] The combination is described as the product of channel means raised to the sensitivities, in words.
- [ ] A zero-GDD day keeps quality finite and explains the thermal fallback.
- [ ] Accumulators reset after the close and the next day does not double-count.
- [ ] Settlement uses the live closed value, labelled, never a diagnostic.
- [ ] The closed quality appears in zone means, field quality and NAV.
- [ ] A missing close is listed per cell.

## Core dependencies (out of scope)

- The day-close kernel, its sensitivities and the thermal fallback are engine-owned (`spatial/kernels.ts`).
- Grid tick accumulation and dirty-bit handling are engine-owned (`spatial/grid-tick.ts`).
- The UI displays closed values and never recomputes quality itself.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/game/feedback.ts:13` `FarmDelta` tracks cash, messages, alerts, deadlines, day and phase - no quality - so `DayRecapDialog` cannot mention the close that just happened at Night.
  - `src/_astro/src/game/season-recap.ts:159` shows an estimated Growing crops value but never the quality factor behind it; a student cannot connect the closed quality to NAV.
  - `src/farmbench/tools/registry/grid.ts:117` publishes `fieldQDay` and `qDayByZone`, but the only renderer is the generic details list in the journal; there is no ring, bar or word.
  - No component exposes the six channels: not the field desk (`field-desk.tsx:160` hints only scalar record keys), not the crop desk, not the season recap.
  - `thermalUnweighted` and `thermalCount` (`grid-tick.ts:178`) are persisted in snapshots but never surfaced, so the zero-GDD rescue cannot be shown.
  - The reset that prevents double counting (`grid-tick.ts:1056`) has no visible `closed once` checksum or "fresh totals" confirmation.
  - `src/_astro/src/game/glossary.ts` has no "sensitivity", "day close" or "quality channel" entry.
  - No evidence card host exists in the Guided Farm; the AI cockpit's RunDetail shows only grid record counts (`RunDetail.tsx:160`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
