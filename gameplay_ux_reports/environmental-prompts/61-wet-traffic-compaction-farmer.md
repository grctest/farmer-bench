# Wet-traffic compaction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the readout level, not at the decision level. The field card publishes a "Compaction" chip as a percentage with a warning tone above 0.5 (`src/_astro/src/game/crop-plan.ts:151-160`), the field desk shows trafficability as a pill with the engine's reason (`src/_astro/src/components/game/field-desk.tsx:1179-1184,1223-1231,1296-1300`), the stand card shows water-filled pore space with a numeric readout (`src/_astro/src/components/game/field-stand-card.tsx:148,349-352`), and the water desk lists WFPS and trafficability per field (`src/_astro/src/components/game/water-desk.tsx:1815,1855-1857,1890-1905`). The glossary defines Trafficable (`src/_astro/src/game/glossary.ts:74-77`). But the prompt's core loop is missing: no heavy-pass order previews implement weight, compaction debit or yield-factor before → after; no relief card offers tillage / freeze-thaw / rooting with shares and costs; no persisted compaction history chart; no harvest summary attributes a loss to compaction; and the 0.85 WFPS activation and 0.75 yield floor are nowhere in the UI. `field-pass-planner.tsx:65-111,203-264` handles stone and weed passes, not compaction, and `machine-dossier.ts:1295-1302` only notes that compaction was recorded. The number is visible but inert — exactly the "notice that expires by morning" failure the prompt warns against, except here the chip persists without a story.

## What the prompt asks for

- Soil moisture and trafficability in front of every heavy operation, with compaction cost previewed before dispatch.
- A compaction reading that persists across days and seasons until tillage, freeze-thaw or roots relieve it.
- A compaction factor with a 0.75 floor visible on the field and attributed in the harvest summary.
- Relief as a real choice: tillage, freeze-thaw and rooting with documented shares and a bounded deep-rip work order with cost.
- Teaching the distinction between a wet field (today's trafficability) and a compacted field (a persisted scar).
- A field card Soil block with moisture, WFPS and the 0.85 line, trafficability pill with reason, compaction bar 0-1 with a plain word and yield factor.
- An operation warning with implement weight in tonnes, compaction debit and yield factor before → after, all estimates until settled.
- An in-dialog receipt naming field, implement, moisture at the time and compaction before → after, with `Do another field`.
- Field and implement pickers with labels (name, acres, crop, weight), a bounded whole-number depth stepper in mm, and a display-only compaction bar.
- Keyboard path with Escape and a dirty guard, 360 px stacked Soil block, 44 px targets, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil moisture and field capacity | partial | partial | partial | `src/_astro/src/components/game/water-desk.tsx:1496-1499,1694-1696` shows mm with capacity; `crop-plan.ts:135-148` shows a Soil water chip. |
| WFPS with 0.85 activation line | partial | partial | no | `field-stand-card.tsx:349-352` and `water-desk.tsx:1855-1857` show a %; no 0.85 line or explanation is drawn. |
| Trafficability pill with reason | partial | partial | partial | `field-desk.tsx:1179-1184,1223-1231,1296-1300` shows "not trafficable" plus reason text. |
| Compaction value with plain word | no | no | no | `crop-plan.ts:151-160` prints a % with tone only; no bar, word ("firm"/"heavy") or yield factor. |
| Compaction persisted across days | partial | partial | partial | `machine-dossier.ts:1295-1302` notes a recorded compaction value; no history chart ties it to passes. |
| Heavy-pass preview with weight and debit | no | no | no | No implement-weight or compaction-debit input in `src/_astro/src/game/action-fields.ts`; `field-pass-planner.tsx:203-264` covers stone/weed only. |
| Yield factor with 0.75 floor | no | no | no | No `yieldFactor` or floor symbol in the client. |
| Relief card (tillage / freeze-thaw / roots) | no | no | no | No relief rows in `field-desk.tsx` or `field-pass-planner.tsx`; `crop-plan.ts:163-166` shows only a tillage-system string. |
| Deep-rip work order with cost | no | no | no | No rip action in `action-catalog.ts` or `work-orders-desk.tsx:222-248`. |
| Harvest attribution of compaction loss | no | no | no | `src/_astro/src/game/harvest-attribution.ts` and `season-recap.ts:810-816` have no compaction line. |
| In-dialog pass receipt | partial | partial | partial | Generic `ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:1043-1129`) has no moisture-at-time or compaction before → after lines. |
| Named field / implement pickers | partial | partial | partial | `src/_astro/src/game/entity-choices.ts:39` provides named fields; many desks still print ids (`field-desk.tsx`, `field-pass-planner.tsx:65`). |
| Missing moisture read as unavailable | partial | partial | partial | `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`) but is not used for a missing moisture read at a gate. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **Compaction is a chip, not a persisted scar.** `crop-plan.ts:151-160` shows a percentage and tone; there is no bar + word + yield factor, no history with pass/relief markers, and no cross-season carry view.
- **The 0.85 and 0.75 constants are invisible.** WFPS is shown as a bare % (`field-stand-card.tsx:349-352`, `water-desk.tsx:1855-1857`) and no yield-factor floor appears anywhere, so the uplift and its bound cannot be taught.
- **No pre-dispatch deal.** `action-fields.ts` has no implement-weight, compaction-debit or depth field for heavy operations; `field-pass-planner.tsx:203-264` offers stone/weed passes only. The player cannot see the cost of a wet pass.
- **No relief mechanics in the UI.** Tillage is a string chip (`crop-plan.ts:163-166`); no tillage/free-thaw/rooting shares, no deep-rip order, no cost or carryover projection.
- **No harvest attribution.** `harvest-attribution.ts` and `season-recap.ts:810-816` never mention compaction, so a low yield cannot be traced to the pass.
- **Trafficability is shown but not a gate with alternatives.** `field-desk.tsx:1223-1231` shows a pill; no dialog offers a lighter implement or another field when blocked.
- **Receipt lacks the causal numbers.** `action-dialog.tsx:1043-1129` shows settled lines generically; no moisture-at-time, compaction before → after or implement weight is preserved.
- **No glossary term for compaction.** Trafficable exists (`glossary.ts:74-77`), but "compaction", "water-filled pore space" and the 0.75 floor are undefined.

## Proposed UX

- **Rebuild the field card Soil block as a two-row story.** Row 1 — today: `Soil water 42 mm · 68% of capacity`, `WFPS 82% (uplift begins at 85%)`, `Trafficability: not trafficable · 34 mm standing water`. Row 2 — persistent: `Compaction 0.62 · heavy · yield factor 0.83 (estimate)` with a display-only bar, word label and number. Keep the chip from `crop-plan.ts:151-160` but add the word and factor.
- **Operation warning in the order dialog.** Above Review, show implement weight in t, the compaction debit, and yield factor before → after, each tagged `estimate`, with the moisture reading and its age. A blocked field keeps Review visible but disabled with "Too wet for this implement · next workable window in 2 days", and offers a lighter implement or another field as enabled alternatives.
- **Depth and picker controls.** Field picker from `entity-choices.ts:39` showing name, acres, crop and compaction word; implement picker labelled with weight in t; whole-number depth stepper in mm defaulted to the last pass, bounded to field area; compaction bar is read-only.
- **Relief card in the field plan.** Three rows — tillage (share, fuel, residue effect), freeze-thaw (read-only day count, never a slider), rooting cover (share and seed) — plus a deep-rip button opening a bounded work order with hours, fuel, expected relief and carryover projection in `work-orders-desk.tsx:222-248`.
- **History chart.** Compaction over days/seasons with markers for each pass and relief, paired with a text summary; cause and effect in one picture, static under reduced motion.
- **Receipt and harvest line.** After settling, keep a dialog receipt with field, implement + weight, moisture at the time, compaction before → after and yield factor before → after, plus `Do another field` (`action-dialog.tsx:1043-1129`). Add a compaction-attributed shortfall line to `harvest-attribution.ts` and `season-recap.ts:810-816`.
- **Empty state:** "No compaction recorded on this field. Heavy passes on wet soil are what create it."

## Data and server needs

- Project into the field observation: `compaction01` with a persisted date/history, `compactionWord`, `yieldFactor` with `basis: estimate`, `wfpsPct` with the 0.85 activation flag, `trafficabilityReason`, `nextWorkableWindow`, `implementWeightT`, `compactionDebitEstimate` and relief shares by type (`src/_astro/src/game/crop-plan.ts:151-160`, `field-desk.tsx:1179-1184` already read adjacent keys).
- Publish the settled compaction and yield factor after a pass through `preview-details.ts:20-64` so the estimate and the settled value can differ honestly; keep seed redaction (`:8,30`).
- Do not let the client compute WFPS uplift or the 0.75 floor; `src/_elysia/app/src/sessions/observation.ts:3275` publishes the pore-space value.
- Supply named implement and field options from `entity-options.ts:171` and `entity-choices.ts:39` so ids stop appearing in order dialogs.
- If the engine publishes a static saturation instead of a live measurement, the UI must say "moisture not read" through `NotPublished` (`game-ui.tsx:209-219`), never 0%.

## Accessibility

- Keyboard path: field card → operation wizard → preview → confirm → receipt, focus restored to the field card; Escape closes with a discard guard when depth changed (`action-dialog.tsx:264-285`).
- Compaction is bar + word + number; wetness and trafficability carry icon + text; mm, % and the 0-1 factor use tabular figures consistently.
- Reduced motion: bar snaps and history chart does not animate points (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: Soil block rows stack with wrapped text and no overflow; trafficability pill and confirm button ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the order dialog open; bar, icon and pill names match visible text.
- Plain copy: add Compaction, Water-filled pore space and Yield factor to the glossary; only Trafficable exists (`glossary.ts:74-77`).

## Player mental model and learnability

- **Prerequisites:** soil holds water, machines are heavy, wet things deform.
- **Likely misconception:** compaction is just a bad soil type, or the warning clears tomorrow. The persisted bar and history show the farm wrote the scar by driving, and only relief takes it down.
- **First success:** watching the bar tick up after one knowingly wet pass, then down after a tillage relief.
- **Teaching order:** trafficability → wait or go → debit → persistence across days → relief → yield line at harvest.
- **Safe practice:** Practice mode with a low-value field; the warned pass is allowed and relief can follow.

## Usability risks

- **Wet field read as compacted field** - prevention: two separate rows with different timelines; recovery: history shows moisture returning while compaction stays. Today both are collapsed into a chip and a pill.
- **Warning dismissed as noise** - prevention: carry the projected yield factor, not just "wet"; recovery: harvest attributes the loss. Neither exists now.
- **Trust risk: yield factor read as exact** - prevention: tag it a modelled estimate and show settled only at harvest; recovery: season recap compares actual vs projection.
- **Relief assumed free or instant** - prevention: list fuel, hours and freeze-thaw wait; recovery: each relief is a work order with a receipt.
- **Blocked pass shows a disabled button with no reason** - prevention: write the reason and next window on the disabled Review and offer enabled alternatives; recovery: journal the refusal with moisture at the time.
- **Missing moisture read as dry** - prevention: "moisture not read" and a closed gate, never 0%; recovery: retry the read.

## Emotional experience and pacing

- **Before:** urgency — the window is closing and the crop is waiting.
- **During:** a deliberate pause weighing two honest costs; the preview is calm (level 1).
- **After:** the calm of a dry pass or the dull weight of a knowingly smeared field, then a plan to fix it.
- **Peak and ending:** the peak is the first relief pass dropping the bar; the ending is the harvest line. Remove guilt-tripping and red alarm flashes — stay matter-of-fact.
- Never celebrate a wet pass; a level 2 bar movement with a plain reason is enough (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Compaction bar rises after a wet pass** (level 2): bar fills to the settled value and word changes "firm" → "heavy"; reduced motion: final bar + 150 ms highlight; sound: low earth thud, opt-in.
- **Relief pass completes** (level 2): bar retreats and history marks the relief; reduced motion: static chart; sound: soft tillage pass, opt-in.
- **Trafficability blocked** (level 1): calm amber pill with reason and next window; reduced motion: static; sound: none.
- No screen shake or alarm colour on a compaction event.

## Open questions

- Is one compaction bar per field enough, or do students need the zone view (`grid-telemetry.tsx:251` has a `compaction01` layer) to believe persistence?
- How much of the WFPS math must a student see before the 0.85 line feels fair rather than arbitrary?
- Should a warned-but-allowed pass require a second acknowledgement, or does that become nagging?
- Can a next-workable-window be shown when the weather surface publishes no future-day verdict (`weather-strip.tsx:163-169`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows moisture, trafficability with reason and persisted compaction before any operation.
- [ ] A heavy pass on wet soil previews debit and yield-factor change, and posts the settled value.
- [ ] Compaction persists across days and is relieved by tillage, freeze-thaw or roots — never reset by a notice expiring.
- [ ] The same compaction value appears on the field card, operation preview and harvest summary.
- [ ] The yield factor is an estimate until harvest and the harvest summary attributes the loss.
- [ ] A blocked pass names the next window or a valid alternative.
- [ ] No raw tool name or field id appears; the field is a picker with name, acres and crop.
- [ ] Depth is bounded, unit-labelled and defaulted; the compaction bar is display-only.
- [ ] The preview shows the deal above Review and the receipt repeats settled values; Escape closes and returns focus.
- [ ] At 360 px the Soil block stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: a wet pass previews a debit, the settled post differs only by settlement, and history records it.

## Core dependencies (out of scope)

- The compaction curve, 0.85 WFPS activation, 0.25 cap and 0.75 yield floor are engine calibration; the UI displays them.
- Live WFPS and any zone-level infiltration modifier are engine-owned; a static saturation must not be labelled a live measurement.
- Trafficability gating and tillage policy multipliers are engine authority.
- Harvest yield settlement remains engine authority. A heavy-pass compaction preview and a deep-rip action do not exist in the current tool contract; adding them is a core change.
