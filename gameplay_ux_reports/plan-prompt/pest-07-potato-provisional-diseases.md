# Potato PVY and blackleg (provisional) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-07-potato-provisional-diseases.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the two diseases exist as distinct provisional profiles and the spray path is honestly refused, but the player never gets a dedicated entry for each disease, a labelled reference-cost card, a $0 potato receipt, a feedback capture, or an AI no-settlement trace.

## What the prompt asks for

- PVY and blackleg as two separate entries, each with its own profile, never collapsed into one.
- A clear provisional / research-in-progress mark wherever either appears.
- An explanation that late blight is the active potato problem and the other two are informational.
- No invented loss, treatment charge or resistance penalty for a provisional disease.
- Reference figures ($38/acre, $32/acre, 55%, 50%, 30%, 28%) labelled "reference only - not charged", and "not yet simulated" instead of 0% loss.
- Scouting that can surface each entry honestly, plus an empty state for no provisional events.
- A bounded feedback form with a live counter, prefilled entry name, and a confirmation that stays until dismissed.
- A watch/bell that only produces inbox notes for real events.
- A later promotion from Provisional to Active, announced with a journal note.
- 360 px stacking, keyboard paths, text + icon + pattern status, 44 px targets, axe-clean with an entry open.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct PVY / blackleg profiles | partial | partial | partial | Engine has `potato_pvy` and `potato_blackleg` as separate profiles (`src/farmbench/engine/pests.ts:433`, `:448`); the Pest desk lists them as chips per field (`src/_astro/src/components/game/pest-desk.tsx:607-631`) |
| Provisional mark everywhere | partial | partial | no | "provisional" suffix on the profile chip (`pest-desk.tsx:627-629`), `provisional · no settlement` badge in Crop protection (`:1520-1522`), `· provisional` on the field card (`field-stand-card.tsx:388`); no ribbon or AI trace mark |
| Late blight named as active / precedence explained | no | no | no | `profileForCropState` keeps late blight first by insertion order and excludes provisional profiles unless requested (`pests.ts:535`), but no surface says "Late blight takes precedence on potatoes this week" |
| No invented loss or treatment charge | yes | yes | partial | Spray is disabled for a provisional profile with a reason (`pest-desk.tsx:1463-1465`); no settlement path exists for the two profiles (`pests.ts:428-432` comment); the AI trace has no settlement badge |
| Reference cost / efficacy / loss labelled reference-only | partial | partial | no | Compare card shows cost/acre and efficacy as live-looking values (`pest-desk.tsx:1336-1350`); loss band only as "estimate/low" (`:1586-1590`); no inline "not charged" label |
| Scout surfaces each entry honestly | partial | yes | partial | Scout returns one chosen profile plus threshold/economics (`src/farmbench/tools/registry/field-work.ts:700-800`); the Pest desk selects one field/profile at a time (`pest-desk.tsx:1487-1508`) |
| Empty state "No provisional disease events this season." | no | no | no | Nearest empty states are generic ("No pest records match.", `pest-desk.tsx:354-357`) |
| Watch / bell per entry | no | no | no | No per-entry watch control in `pest-desk.tsx`; alerts are engine-generated (`src/farmbench/engine/observe-alerts.ts:1360`) |
| Bounded feedback form with counter and persistent confirmation | no | no | no | No feedback control in the Pest desk or `action-dialog.tsx` |
| Promotion note when a disease becomes active | no | no | no | No changelog/journal surface for profile promotion |
| Keyboard / 360 px / axe / 44 px | partial | partial | partial | Cards are buttons and tables with captions (`pest-desk.tsx:368-372`, `:1184-1211`); no explicit 360 px or target-size evidence in these components |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- The Pest desk has no per-disease entry card: PVY and blackleg appear only as small chips inside the field profile list (`pest-desk.tsx:616-631`), so a student cannot open PVY and blackleg side by side and see two distinct profiles.
- There is no "Learn about potato virus Y" suggestion; `src/_astro/src/game/suggestions.ts:160-175` emits one generic "Scout the field" pest suggestion.
- The potato field card shows a single pest row from the server projection (`field-stand-card.tsx:381-392`), not a secondary "Other potato risks: PVY (provisional), Blackleg (provisional)" line under the active late-blight card.
- `$38/acre`, `$32/acre`, `55%`, `50%`, `30%` and `28%` are never rendered as a labelled reference block. `protectionCompare` prints cost/acre and efficacy for the selected profile only (`src/_astro/src/game/pest-plan.ts:1387-1408`), with no "reference only - not charged" phrase.
- The spray receipt has no $0 line for PVY and blackleg, and the action dialog's receipt stage (`action-dialog.tsx:428-445`) only reports what the engine settled.
- The AI trace groups pest calls under a domain card (`decision-trace.ts:61-64`, `decision-trace-panel.tsx:298-327`) and never states "Active: late blight. Informational: PVY, blackleg. No settlement applied."
- There is no feedback affordance, no watch affordance, and no promotion announcement anywhere in the game shell.

## Proposed UX

- Add a "Potato risks" drawer to the Pest desk, above the generic profile list: two rows, "Potato virus Y (PVY)" and "Potato blackleg", each with an icon, a text "Provisional" ribbon, its host, conditions (degree-day band and wetness where published), and a reference block `$38/acre · 55% efficacy · up to 30% loss - reference only, not charged`.
- Selecting a row opens a detail card that names late blight as the active settlement and shows the sentence "Late blight takes precedence on potatoes this week." with a link to the late-blight profile row.
- Replace "loss 0%" with the literal "not yet simulated" and a short "what a future promotion would change" disclosure.
- On the potato field card, add a quiet secondary line under the active pest row: "Other potato risks: PVY (provisional), Blackleg (provisional)" that opens the drawer.
- In the action dialog for `spray_field` on a provisional profile, show a pre-commit deal block: "Active disease: late blight · PVY $0 · blackleg $0", and repeat the $0 lines in the receipt.
- Add a "Report a problem with this entry" ghost button on each card that opens a small dialog: entry name prefilled, textarea with `maxLength` and "N / 500" counter, Send; the confirmation "Thanks - your note was recorded" plus the sent text stays until Dismiss.
- Add a bell toggle "Watch PVY" whose empty state is "No provisional disease events this season." and which only lists real engine events.
- Add a journal note template for promotion: "PVY is now an active disease - you may see a settled loss; the provisional band is retired."
- Primary flow: pest desk -> Potato risks -> PVY card -> read provisional notice -> Close; or field card -> secondary line -> drawer -> Blackleg card. Both end with the player able to say which disease is charged and which is not.

## Data and server needs

- `fieldPests` already carries `provisional`, cost, efficacy, loss, stages and degree-day fields (`src/_elysia/app/src/sessions/observation.ts:3600-3620`); the frontend needs a stable per-profile `referenceOnly: true` and `settlement: 'none'` flag rather than inferring it from `provisional`.
- The potato receipt needs an engine-published zero line per provisional profile, or a frontend derivation from the same `fieldPests` row shown in the deal block.
- Watch subscriptions need an inbox event source; promotion needs a journal/changelog event from the engine when a profile loses `provisional`.
- Feedback needs a persisted player-note channel (or an inbox file) with a bounded length and a receipt.

## Accessibility

- Each entry card's accessible name begins "Provisional - Potato virus Y (PVY)" so status is never colour-only.
- The Provisional ribbon is text plus a hatched border pattern, not a coloured pill alone.
- Keyboard path: field card secondary line -> drawer list -> entry -> reference block -> feedback; Escape returns focus to the field card.
- Reference figures read with units: "38 dollars per acre, reference only, not charged".
- At 360 px the two cards stack, the ribbon stays first in reading order, and the reference block wraps without horizontal scroll; 44 px targets on the card, bell and feedback buttons.
- The no-settlement trace is a static text block with no motion dependency.

## Player mental model and learnability

- **Prerequisites:** the student grows potatoes and has seen late blight as the active potato problem.
- **Likely misconception:** a listed disease with a dollar figure will charge them at spray time. The entry says "reference only - not charged" beside every figure.
- **First success:** open PVY and blackleg and see two different profiles, each provisional, each with no charge.
- **Teaching order:** the two entries, the Provisional ribbon, late-blight precedence, then what promotion would change.
- **Safe practice:** scouting the field returns the entries as informational and the ledger does not move.

## Usability risks

- **Expecting a spray to be charged or applied** - prevention: the provisional spray is disabled with "Treat only on a scout reading" (`pest-desk.tsx:1464`); recovery: the drawer points to the late-blight row.
- **Reading the two diseases as one** - prevention: two named cards with different hosts and numbers; recovery: the drawer keeps them listed separately after a filter change.
- **Reading reference figures as real losses** - prevention: inline "reference only - not charged"; recovery: the receipt's $0 lines.
- **A missing loss shown as zero** - prevention: "not yet simulated"; recovery: the promotion disclosure explains the future path.
- **A feedback confirmation that vanishes** - prevention: the confirmation is a persistent card with the sent text; recovery: it can be dismissed deliberately.

## Emotional experience and pacing

- **Before:** curiosity about two diseases the player has heard of.
- **During:** trust-building - distinct entries, honest labels, no fake numbers.
- **After:** confidence that the game does not pretend to simulate what it does not.
- **Peak and ending:** opening the second distinct entry is the peak; checking back for a promotion note is the ending.

## Juice and feedback moments

- **Provisional ribbon** (level 0): static text plus pattern on each card; reduced motion: same; sound: none.
- **No-settlement trace** (level 0): "Active: late blight. Informational: PVY, blackleg. No settlement applied."; reduced motion: same; sound: none.
- **Promotion note** (level 1): a journal entry that changes the ribbon to Active and explains the new settlement; reduced motion: static note; sound: none.
- **Feedback receipt** (level 1): the confirmation card settles in place with the sent text; reduced motion: no slide, just the card; sound: none.

## Open questions

- Do students read "provisional" as "not real" or as "still being researched"?
- Should a reference cost be shown at all if it is never charged, or does it teach the wrong anchor?
- How should a promotion be taught without making players distrust the earlier card?

## Acceptance criteria

- [ ] A student sees PVY and blackleg as two distinct entries with distinct profiles.
- [ ] Each is marked provisional in text on every surface where it appears.
- [ ] Late blight is named as the active potato problem and is never shadowed.
- [ ] No phantom loss, charge or resistance is applied for either provisional disease.
- [ ] The UI explains the difference between a documented risk and a simulated one.
- [ ] A future promotion is announced and explained in the journal.
- [ ] Rejections and no-ops are specific and non-destructive.
- [ ] No disease id, internal code or JSON appears on the cards; every reference figure is labelled "reference only - not charged".
- [ ] The feedback field is bounded with a live counter and its confirmation stays until dismissed.
- [ ] The potato receipt names late blight as active and shows $0 for PVY and blackleg.
- [ ] "Not yet simulated" is used instead of 0% loss; the Provisional ribbon is text, not colour.
- [ ] At 360 px there is no overflow and axe is clean with an entry open; a test names the no-settlement badge.

## Core dependencies (out of scope)

- Whether PVY and blackleg get live pressure, treatment and settlement paths.
- First-match ordering among potato diseases.
- Degree-day bands, thresholds and resistance constants for each profile.
- A persisted watch/promotion event stream and a player-feedback channel.
