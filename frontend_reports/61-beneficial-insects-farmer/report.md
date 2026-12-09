# The beneficial-insects farmer

## Verdict
Playable with manual fallback: More Tools lists `release_beneficials` and its dialog collects the required field and beneficial id, and Manual renders every schema field including `beneficial_id`; but there is no beneficial profile or active-release surface, the greenhouse release has no field control in either mode, and core's M-61-1/L-61-2 remain open. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Scout a field for active pest guilds, pressure and crop stage.
2. Compare beneficial profiles (target guilds, efficacy, cost, persistence) and pick one that fits the crop.
3. Buy and release inside the persistence window; under cover use the greenhouse beneficial action.
4. Skip the spray the release replaces, and check the label before any unavoidable spray because spraying expires releases.
5. Re-scout, re-release before expiry, then harvest, sell and repeat across the 365-day season.

## Required actions
- Orientation: `get_field_status`, `scout_field`, `get_observation`.
- Release: `release_beneficials` (`fieldId`, `beneficialId`, optional `lotId`), `manage_greenhouse action=beneficials`.
- Interplay and guardrails: `get_crop_protection_label`, `spray_field`.
- Economics and settlement: `get_inventory` (beneficial lots), `harvest_field`, `sell_product`, `end_phase`/`advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Scout field | Yes (`Scout a field`) | Yes, field picker | Job only | Result is raw Inbox text; no pest-guild summary |
| Release beneficials | More tools → specialist: field select plus beneficial text (required args only) | Yes: field picker, `beneficial_id` free text (no catalog picker) | Job only | No beneficial profile, target-guild, cost or persistence preview |
| Greenhouse beneficials | Listed in More tools, but the dialog has no controls | Partial: action, mode and beneficial render; the field id is not in the generated schema | Job only | No Guided action/mode selector; no field control; ids are free text |
| Spray / avoid spray | Yes (`Spray a field`) | Yes | Job only | No warning that a spray expires active releases |
| Field status | Yes (`Check a field`) | Yes | Job only | No release persistence or suppression view |
| Inventory lots | Yes (`Check inventory`) | Yes | Job only | Lots are not linked to beneficial profiles |
| Harvest / sell | Yes | Yes | Job only | No suppression or yield attribution |
| Records / ids | Records dialog lists published ids | Records dialog | n/a | Beneficial catalog ids are not farm records |
| Time advance | Yes | Yes | n/a | No phase prompt tied to release windows |

## Critical gaps
1. **No beneficial-specific Guided form or picker.** The specialist fallback (`src/_astro/src/game/action-catalog.ts:624-640`) exposes `release_beneficials`, and `missingRequiredKeys` (`:419-449`) turns the core required groups for `fieldId`/`beneficialId` (`src/farmbench/tools/registry.ts:517-520`) into two inputs. `beneficialId` has no entity options (`src/_astro/src/game/entity-options.ts:41-99`), so it is a bare text box with no target guilds, efficacy, cost or persistence.
2. **Greenhouse release is unreachable in Guided, and incomplete in Manual.** `manage_greenhouse` has no required argument group, so the generic dialog renders no inputs at all (`action-catalog.ts:544-561`); the action, mode and beneficial fields cannot be chosen. Manual renders the generated properties (`schema-form.tsx:838-848`, `:889-927`), but the schema is narrowed to described arguments and does not expose the field id, so the release cannot be aimed at a greenhouse from the form.
3. **No biological-control surface.** Active releases and remaining persistence exist only as farm records (`src/_elysia/app/src/sessions/records.ts:135-184` via `records-dialog.tsx:20-30`) or Inbox text from a read tool; there is no card linking a release to its target guilds, days remaining or suppressed pressure.
4. **No spray-expiry warning.** The spray dialog is the generic form (`action-dialog.tsx:73-112`); nothing says that spraying expires a release before the player confirms.
5. **More Tools is an index, not a usable form for optional arguments.** Specialist dialogs show only required keys plus the curated extras (`action-catalog.ts:544-561`), so multi-action or filter-style tools open with no controls.
6. **AI remains a generic job launcher.** No persona brief, stance or per-turn oversight (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Biological control** card to Guided: active releases by field, target guilds, days remaining, pressure suppressed, cash spent and a spray-expiry warning.
2. Add a **Release beneficials** chore with a field target and a beneficial picker sourced from published profiles, showing target guilds, efficacy, cost and persistence before confirmation.
3. Add a **Greenhouse** chore exposing `action`, `mode` and beneficial selects instead of relying on a schema-less generic dialog.
4. Let the generic specialist dialog expand optional fields (an "all fields" disclosure) so More Tools can actually drive multi-action tools.
5. Link pest/beneficial Inbox output to the relevant action with a prefilled field.
6. Add a strategy preset/stance to session creation (seed and horizon are now present).

## Priority
P1: beneficial picker and release card (blocks the persona's decision). P1: greenhouse action form. P2: all-fields disclosure and spray-expiry warning. P3: AI persona brief.

## Acceptance script
1. Open `/game`, start a farm (the form now has seed, blind-seed and horizon inputs).
2. Open More tools, search `release_beneficials`; confirm the field selector and beneficial text input render.
3. Confirm the beneficial input offers no catalog options (current) or the new profile picker after the fix.
4. Open More tools, search `manage_greenhouse`; confirm the dialog has no controls (current) or the new action/mode form after the fix.
5. In Manual, select `release_beneficials`; confirm `beneficial_id` renders as a text input instead of disappearing.
6. Open Records and confirm which release/beneficial ids the farm publishes.
7. Open Shop and confirm seed and input ordering is reachable from the Guided header.
8. Attempt a spray on a field with a release recorded and confirm no expiry warning is shown (current).

## Core dependencies (out of scope)
- M-61-1 (Medium): settlement omits `activePestIds`, so a release can claim a suppression factor for a guild with no pressure.
- L-61-2: the greenhouse beneficial counter never decays.
- `release_beneficials` and `manage_greenhouse` exist in core; no new core tool is needed.

## Post-pass update
- **What changed since the first pass:** The Guided header now opens Shop, Records and a searchable More Tools index (`GameScreen.tsx:606-629`, `:810-835`); the index includes every available tool through the specialist fallback (`action-catalog.ts:624-640`). Session creation now has seed/blind-seed/horizon inputs (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). Entity fields are no longer hidden in Manual: `schema-form.tsx:676-730` renders a picker when records exist and `:732-754` renders a hinted free-text input otherwise. The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no beneficial profile picker or biological-control card; no greenhouse action form in Guided; specialist dialogs hide optional fields; no spray-expiry warning.
  - Core dependencies: M-61-1 settlement suppression; L-61-2 greenhouse counter decay.
