# Apple orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-01-apple-orchard.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block` and `get_perennial_profiles/status` are available tools, but there is no Perennials shop section, orchard block card, NAV card, window alert or not-bearing panel.

## What the prompt asks for

- The orchard as a capital asset, present in Holdings and NAV from day one.
- Honesty about the horizon: an apple block cannot bear inside one 365-day run, said with warmth rather than an error.
- The annual care rhythm: dormant pruning in winter, fruit thinning inside the crop-load band, once per year each.
- Chill hours as a weather-driven sleep meter.
- Training system as a real choice: more yield versus more establishment cost.
- Biennial and overload effects explained.
- The block can be sold or removed with a clear salvage story.
- Guided Farm Perennials shop section, orchard block card on the map, prune/thin suggestion, window inbox alert, NAV card in Holdings.
- Manual Perennials tools, block picker, Orchard records.
- AI establish/prune/thin decisions and the "not bearing" outcome as an honest horizon note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Perennials in the Shop | no | no | no | Shop has seeds/inputs/animals/equipment/people tabs only (`shop-dialog.tsx:8-16`) |
| Orchard block card on the map | no | no | no | Map draws fields, herds and buildings; a block lives on a field (`farm-board.tsx:44-68`, `src/farmbench/engine/state/field-state.ts:228`) but is not shown |
| Establish block with training choice | partial | partial | no | `establish_perennial_block` is a specialist tool (`action-catalog.ts:624-640`) or tool list (`PlayScreen.tsx:667-792`); generic form (`schema-form.tsx`) |
| Prune in the dormant window | partial | partial | no | `prune_perennial_block` tool; window is enforced server-side, not shown in the UI |
| Thin inside the crop-load band | partial | partial | no | `thin_perennial_fruit` tool; no band display |
| Age tracker / chill meter / crop-load dial | no | no | no | No block detail view; field tile shows crop/stage/acres only (`view-model.ts:72-88`) |
| NAV and salvage card | no | no | no | Single NAV number in HUD/badges (`view-model.ts:156-163`) |
| Window alerts with actions | partial | partial | no | Generic alert/deadline lists (`evidence-lists.tsx:143-356`) with an enabling tool chip, not an orchard-specific card |
| "Not bearing yet" explanation | no | no | no | Harvest error arrives as a code/message (`language.ts:32-38`) |

## Gaps

- No Perennials entry point in the shop or any dedicated perennial surface; blocks are discovered only through tool names.
- The block has no card: no age tracker, chill meter, crop-load dial, prune/thin chips or NAV line.
- Training systems cannot be compared before establishment; the form lists raw options.
- The dormant window and once-per-year rules are invisible before submission, so refusals feel arbitrary.
- There is no "not bearing this run" panel; the horizon lesson is lost in an error message.
- Removal/salvage and NAV basis are not shown anywhere.

## Proposed UX

- **Perennials section** in the Shop with profile cards (chill hours, bearing year, cost/acre, yield, price, windows, training options). Apple gets a "long-horizon asset" chip.
- **Orchard block drawer** from the field tile: age tracker ("Year 2 of 4 until bearing"), chill progress ("640 of 900 chill hours"), crop-load dial with numeric input and band words, prune/thin status chips, NAV line and next action.
- **NAV card**: establishment basis, current value, removal salvage, and a short explanation of the difference.
- **Window alert card**: "Prune window opens in 5 days" / "Thin window closes in 10 days" with the enabling action.
- **Not-bearing panel**: "Apple trees first bear in year 4. This block is year 2. It is earning NAV, not fruit." linking to the orchard timeline.
- **Training comparison** in the establish dialog: cost, expected yield, structure note.
- Primary flow: profile -> establish -> prune -> thin -> read age tracker -> watch NAV -> remove or sell later.

## Data and server needs

- `TurnContext` needs `PerennialBlockView` (species, acres, age, bearing year, chill hours required/accrued, crop load, band, prune/thin done, NAV, salvage, training system, history) and `PerennialProfileView`; the block is on the field record (`field.perennialBlock`) but is not projected in `observation.ts`.
- Protocol: `PerennialBlockView`, `PerennialProfileView`, `EstablishPreviewView` in `protocol.ts`; routes `GET /api/sessions/:id/perennials` and `GET /api/sessions/:id/perennials/:blockId`.
- The establish/prune/thin previews need cost, window status and yield factor in `PreviewResult.details` (`protocol.ts:690-698`).
- `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), which will hide rootstock/seedling identity - use a safe cultivar summary.
- `records.ts` labels fields but not blocks; a deliberate projection is better than generic Records.

## Accessibility

- The dormant window is a calendar band with text dates as well as day numbers.
- The crop-load dial is paired with a numeric input and the band in words.
- Chill hours are a number with a progress bar and a sentence.
- The age tracker is "Year N of M" with a timeline.
- Reduced motion stops the leaf animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cost, NAV added and years to bearing are shown before establishment.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run.
- [ ] Prune and thin are only possible inside their windows and once per year.
- [ ] Alerts for window opening/closing are actionable, and removal credits salvage once and removes the NAV structure.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill-hour requirement are engine math.
- NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine actually uses.
- Whether a block can bear within a run is set by the bearing-age rule and the horizon.
- Frost and chilling come from the weather system; the UI displays the signal.
