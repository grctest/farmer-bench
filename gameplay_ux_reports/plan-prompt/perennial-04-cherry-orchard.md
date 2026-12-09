# Cherry orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-04-cherry-orchard.md` against the current FarmBench dashboard.

## Verdict

Partially supported - cherry blocks can be established, pruned, thinned, harvested and removed through perennial tools, but the five-year timeline, chill meter, prune/thin chips, NAV-versus-resale table and anniversary notes do not exist in any view.

## What the prompt asks for

- The cherry block as the ultimate long-horizon asset: $20,000/acre, 10,000 lb/acre at 90¢, five years to bearing.
- Honest and kind about the wait: no cherry sale in a 365-day run, but a real NAV and a real orchard.
- 1,000 chill hours - the highest of any crop - as a meter the weather fills.
- Prune window (355-65) and thin band (105-165).
- The biennial swing explained.
- Removal and salvage transparent, including the NAV-basis-versus-resale difference.
- Guided Farm Shop > Perennials cherry profile, five-year timeline block card, prune/thin alerts, Holdings NAV card, anniversary inbox note.
- Manual Perennials tools, block picker, Orchard records.
- AI long-horizon reasoning and the NOT_BEARING outcome with the NAV play spelled out.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cherry profile | no | no | no | Shop tabs lack Perennials (`shop-dialog.tsx:8-16`); `get_perennial_profiles` is a generic tool (`PlayScreen.tsx:667-792`) |
| Five-year timeline block card | no | no | no | No block view; field tile is crop/stage/acres (`view-model.ts:72-88`) |
| Establish / prune / thin / remove | partial | partial | no | Perennial tools via specialist buttons (`action-catalog.ts:624-640`) with raw schema forms (`schema-form.tsx`) |
| Chill meter | no | no | no | No chill data in the dashboard |
| NAV and resale side by side | no | no | no | Single NAV figure in HUD/badges (`view-model.ts:156-163`) |
| Window alerts | partial | partial | no | Generic alert/deadline lists (`evidence-lists.tsx:143-356`) |
| Anniversary inbox note | partial | partial | no | Inbox text only (`journal-panel.tsx:198-241`) |
| "Not bearing" panel | no | no | no | Harvest refusal arrives as a code/message (`language.ts:32-38`) |

## Gaps

- No cherry profile or perennials entry point in the shop.
- No five-year timeline; the long wait is invisible and demotivating.
- No chill meter, crop-load dial or prune/thin status.
- NAV basis and removal resale are never shown together, so the salvage story is opaque.
- Window rules and once-per-year limits are invisible until rejected.
- The NOT_BEARING outcome reads as a failure instead of an honest horizon note.

## Proposed UX

- **Perennials shop section** with a cherry profile card (1,000 chill hours, bears year 5, $20,000/acre, 10,000 lb/acre at 90¢, dormant 355-65, thin 105-165) and a "longest wait" chip.
- **Cherry block drawer** with a five-column timeline ("Year 2 of 5: not bearing"), chill meter, crop-load dial, prune/thin chips, and a two-column NAV / resale table with a short explanation.
- **Alert card** for window notices with actions.
- **Not-bearing panel**: "Cherries first bear in year 5 - the longest wait in the game. This block is year 2. It is building value."
- **Anniversary inbox note** each year with the current year and remaining years.
- **Salvage clarity** in the remove dialog: "Book value $X; removal pays $Y" plus why they differ.
- Primary flow: profile -> establish -> prune -> thin -> inspect NAV/resale -> anniversary -> later bearing.

## Data and server needs

- `TurnContext` needs `PerennialBlockView` (species, acres, age, bearing year, chill required/accrued, crop load/band, prune/thin done, NAV basis, removal resale, history) and `PerennialProfileView`; the block sits on `field.perennialBlock` but is not projected in `observation.ts`.
- Protocol: `PerennialBlockView`, `PerennialProfileView`, `PerennialRemovalPreviewView` in `protocol.ts`; routes `GET /api/sessions/:id/perennials` and `/perennials/:blockId`.
- Establish/prune/thin/remove previews need cost, window status, NAV delta and salvage in `PreviewResult.details` (`protocol.ts:690-698`).
- `redactSeeds` strips keys containing "seed" (`observation.ts:22-36`); use a safe cultivar summary.
- `records.ts` does not label blocks; explicit projection is required.

## Accessibility

- The five-year timeline is text-first ("Year 2 of 5: not bearing").
- The window is a calendar band with text.
- The crop-load dial has a numeric field.
- NAV and resale are a labelled two-column table.
- Reduced motion stops the blossom animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cost, NAV and the five-year wait are shown before commitment.
- [ ] The game never implies a cherry sale inside one 365-day run.
- [ ] Prune and thin respect windows and once-per-year limits; the biennial effect is explained when it applies.
- [ ] Removal shows salvage and clears NAV once; alerts and history are actionable and durable.

## Core dependencies (out of scope)

- The yield factor curve, biennial strength, grade thresholds and chill requirement are engine math.
- NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over.
- The five-year bearing gate and horizon are engine rules.
- Weather-driven chilling and frost come from the simulation.
