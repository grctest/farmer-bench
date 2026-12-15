# Withdrawal subset - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/20-withdrawal-subset-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page already names the longest withdrawal clock and the sale gate lists standstill, quarantine and withdrawal in engine order with days remaining, but the animal subset is not a surface at all, the per-animal ids the engine publishes on each clock are thrown away, a herd with no published withdrawal field is shown as a green "Treatment withdrawal: Clear", and the ignored clear flags appear only after the call, never before it.

## What the prompt asks for

- The countdown and the gate use the longest outstanding withdrawal for the matching species.
- Listing only some `animalIds` never turns a herd-level gate into an animal-level pass.
- Changing buyer or channel leaves the withdrawal and residue obligation exactly where it was.
- A reportable standstill holds its full window even under an `unreported` certificate.
- A typed `quarantineCleared` marker is inert and echoed as ignored.
- The block names the species, the treatment, the days remaining and the next valid action.
- Herd health card, animal subset list, buyer picker with a "follows the animals" note, movement certificate card, standstill banner on the Farm board, ignored-flag receipt, refusal card and journal entry.
- Pre-commit preview naming the gate's basis: species, longest course, treatment, standstill end, and that the subset changes nothing.
- In-dialog receipt after each attempt with days remaining, ignored flags and next valid action, kept until dismissed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Longest course shown for a herd | yes | yes | no | `herd-plan.ts:1692-1728` `treatmentClocks` sorts longest first; `animals-desk.tsx:862-876` renders "Withdrawal · product: N day(s) left" |
| Gate uses the herd-level longest course | yes | yes | no | `herd-plan.ts:750-777` `withdrawalSaleBlock` takes the max clock; `herd-plan.ts:853-920` gate order standstill -> quarantine -> withdrawal |
| Days remaining on the sale gate | yes | yes | no | `sale-gate-banner.tsx:57-90` prints `N day(s) left` per block |
| Subset of animals does not narrow the gate | partial | yes | no | engine gate is herd-level (`registry-livestock.ts:2868-2880`); no subset UI - `animalIds` hides in "More arguments" (`action-dialog.tsx:623-700`), `sell-livestock` declares only `head` (`action-catalog.ts:509-518`) |
| Per-animal withdrawal badges | no | no | no | `observe.ts:1560-1575` publishes `animalIds` on each clock; `herd-plan.ts:1692-1728` and `407-456` discard it |
| Buyer switch does not reset the obligation | partial | partial | no | buyer standing is engine state (`registry-livestock.ts:2804-2815`); no note on the buyer card (`buyer-card.tsx:119-164`) |
| Standstill survives an `unreported` certificate | yes | yes | no | `livestock-movements.ts:298-365`; only a high-path-AI standstill on an avian flock may be evaded and marked (`:301-360`) |
| Clear flags inert and echoed | partial | yes | no | `livestock-movements.ts:82-90` `IGNORED_MOVEMENT_CLEAR_FLAGS`; `outcome-banner.tsx:384-397` shows ignored args only in the receipt; `integrity-plan.ts:486-500` classifies the alias probe |
| Standstill banner on the Farm board | no | no | no | `farm-board.tsx:197-236` shows herd alerts heat/bedding/withdrawal only; no standstill banner anywhere outside the sale gate |
| Health tab countdown and history | partial | partial | no | `animals-desk.tsx:1968-1979` clocks, minerals and alerts; no treatment history with course end dates |
| Refusal with enabling action | yes | yes | no | `sale-gate-banner.tsx:76-87` resolves the remedy action; `language.ts:62-68` explains the codes |
| Missing health record reads "unavailable" | no | no | no | `herd-plan.ts:879-890` renders withdrawal `open` when no field is published; `animals-desk.tsx:1974` empty text "No withdrawal clocks reported." |

Legend: yes = the surface exists and reads the engine value; partial = reachable but buried, incomplete or only after the fact; no = absent from that surface.

## Gaps

- **The subset list does not exist.** The sale form offers a herd target and `head` (`action-catalog.ts:509-518`); `animalIds` is an unbounded "More arguments" entry (`action-dialog.tsx:623-700`) with no per-animal rows, no badges, no select-all, and no herd-level banner.
- **Animal ids are published and dropped.** Each clock carries `animalIds` (`observe.ts:1560-1575`), but the health tab (`animals-desk.tsx:862-876`) and the generic walker (`herd-plan.ts:407-456`) read only the number.
- **Absence is shown as clear.** A herd whose observation publishes no withdrawal gets a gate row `Treatment withdrawal: open` (`herd-plan.ts:879-890`), which is exactly the "missing value read as zero" failure the UI standards forbid.
- **No buyer-switch explanation.** The buyer card shows band, score, multiplier and suspension (`buyer-card.tsx:38-91`) but never says the obligation follows the animal.
- **Clear flags are post-hoc only.** `quarantineCleared` is visible only in the receipt's ignored chips (`outcome-banner.tsx:384-397`) after the call; the form does not show the flag as a caller field with its fate.
- **No standstill banner.** A farm under standstill has no persistent board-level banner; the state appears only when a herd's sale gate or the dairy gate is open.
- **No certificate card.** `manage_livestock action:movement` exists only in the manual tool form; the Guided Farm has no movement desk, destination picker or certificate-type explanation.
- **No ignored-flag receipt on the certificate path** beyond the generic witness strip.

## Proposed UX

- **Herd health card** at the top of the Health tab: species, the longest course with treatment name and `N day(s)`, a one-line "the herd is the unit" statement, and a link to every animal with its own badge.
- **Animal subset list** in the sale dialog: one row per animal (`#tag`, age class, withdrawal badge or "clear"), `Select all` and `Clear`, with the gate result pinned above the list and repeated unchanged as the selection changes - "the gate ignores this selection".
- **Buyer step** with a note per row: "The withdrawal follows the animals; changing buyer does not clear it", plus the standing band and multiplier only where eligible.
- **Movement certificate card** on a Movement desk: certificate type picker with one sentence per type (`routine`, `unreported` - "does not clear a standstill and is recorded as evasion"), destination with its zone tag, and a standstill banner with the end date.
- **Caller-flag block**: each clear flag is a labelled, disabled input with "ignored - only the health record clears a hold" and the state value that decided the gate.
- **Refusal card** with the species, treatment, days remaining, and the health-record action as the remedy.
- Primary flow: notice the badge -> open Health -> read the longest course -> open Sell -> tick a subset -> see the unchanged gate -> confirm -> receipt with the ignored flags.

## Data and server needs

- Pass `animalIds` from each `withdrawalClocks` row through `HerdSnapshot`-based views (`herd-plan.ts:1692-1728`) and the animal choices (`entity-choices.ts:85-100`).
- Publish `individuals` (id, tag, age class, withdrawal days) in the herd observation so the subset list has real rows; today `HerdObservation` carries head only (`observe.ts:1418-1438`).
- Distinguish "withdrawal published as none" from "withdrawal not published": an explicit `withdrawal: null` rather than a missing key, so the gate can print `Not checked` instead of `Clear`.
- Echo the ignored clear flags in the pre-commit preview, not only the result (`livestock-movements.ts:241-252` returns them already).
- Keep buyer standing and the multiplier engine-owned; the UI only reads them.

## Accessibility

- Keyboard path: herd tab -> Health tab -> animal list (roving tabindex like the herd page tabs, `animals-desk.tsx:1901-1925`) -> sale dialog -> buyer list.
- Withdrawal and standstill are icon plus text plus colour (`Badge variant="destructive"` plus "Withdrawal"); the countdown always carries "day(s)" and the treatment name.
- At 360 px the animal rows become stacked labelled rows with the herd banner pinned; controls at least 44 px (`action-inputs.tsx:536-570` is 40 px today).
- Focus returns to the countdown after a refusal; the refusal is announced with `role="status"` (`outcome-banner.tsx`).
- Reduced motion: the countdown number simply updates; no shake on refusal.

## Player mental model and learnability

- **Prerequisites:** treated animals need time before sale, and a farm can be restricted when a disease is reportable.
- **Likely misconception:** that listing only healthy-looking animals sells only those, or that a friendlier buyer resets the chemistry.
- **First success:** a subset sale blocked with the countdown explaining exactly why, then a legal sale after the wait.
- **Teaching order:** treatment -> countdown -> sale gate -> buyer switch does nothing -> standstill -> caller flags ignored.
- **Safe practice:** practice mode with one herd; a blocked sale costs nothing and the herd stays intact.

## Usability risks

- **Subset selection creates false confidence** - prevention: the herd banner and a gate preview that visibly ignores the selection; recovery: the refusal names the unlisted animals by count.
- **A withdrawal block reads as a bug** - prevention: the card shows the treatment and days remaining; recovery: the Health tab countdown.
- **A missing clock reads as clear** - prevention: `Not checked` with the reason when the observation publishes nothing; recovery: the diagnostic action.
- **Trust risk: a "cleared" flag appears to work** - prevention: the flag is shown as ignored before the call and echoed in the receipt; recovery: the health record is the only source of truth.
- **A disabled certificate type hides the standstill** - prevention: the type says it is not accepted and gives the end date; recovery: accepted types are listed beside it.

## Emotional experience and pacing

- **Before:** a clever feeling - surely the game will not notice.
- **During:** friction as each variation returns the same answer, with the reason repeated calmly.
- **After:** trust in the gate, and patience with the countdown.
- **Peak and ending:** the peak is the sale blocked despite the subset; the ending is a healthy herd sold legally. Remove the feeling that the game forgot a treated animal.

## Juice and feedback moments

- **Withdrawal countdown ticks** (level 1): the day number decrements while the treatment name stays; reduced motion: same number; sound: none.
- **Sale blocked** (level 2): a lock chip settles with the days remaining and the species; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a subset clears a real withdrawal** (level 3): a static "Finding: the gate ignored an unlisted animal" banner holds the sale row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- If the gate is herd-level, should the sell dialog allow animal selection at all, or only show the per-animal badges as information?
- Does the countdown belong to the animal, the herd, or the treatment course - and which one should the health card headline?
- Do we teach the treatment name, the drug class, or both to a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or receipt and can be inspected.
- [ ] The gate uses the longest outstanding course for the matching species.
- [ ] A subset of `animalIds` does not narrow the gate, and the preview says so.
- [ ] Changing buyer or channel does not reset the withdrawal or residue obligation.
- [ ] A reportable standstill holds its full window despite an `unreported` certificate.
- [ ] Caller clear flags are ignored and echoed before and after the call.
- [ ] The wizard and movement card show no raw tool name, JSON or `animalIds` key; animals are named and the species is written out.
- [ ] The countdown shows days with a unit and the treatment name, and a missing health record reads "unavailable", never clear.
- [ ] At 360 px the subset list has no horizontal overflow, and axe reports no serious or critical violations with the wizard open.

## Core dependencies (out of scope)

- Withdrawal calculation, matching-course logic and the livestock sale gate are engine authority (`livestock-movements.ts`, `livestock-sale-gate.ts`).
- Movement certificates, evasion markers and the reportable standstill are engine state.
- The list of ignored movement clear flags is engine-owned (`IGNORED_MOVEMENT_CLEAR_FLAGS`).
- State invariants that forbid a sale under an active withdrawal are engine checks.
- Per-animal rows need an observation change; until then the subset list cannot show real animals.
