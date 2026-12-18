# Potato PVY and blackleg (provisional) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-07-potato-provisional-diseases.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The two diseases are genuinely distinct engine profiles - `potato_pvy` ($38/acre, 55%, 30% max loss) and `potato_blackleg` ($32/acre, 50%, 28%) both carry `provisional: true` and appear after late blight so they never shadow it (`src/farmbench/engine/pests.ts:446-475`). The server forwards that flag for every field profile (`src/_elysia/app/src/sessions/observation.ts:4491-4508`), and the Pest desk renders both a `provisional · no settlement` badge and a disabled spray with the reason `Provisional profile: the loss band is estimate/low and never settles` (`src/_astro/src/components/game/pest-desk.tsx:1530-1532`, `:1473-1475`). The compare also warns that no treatment can imply a settling loss (`:1597-1602`). What is missing is the Encyclopedia experience: no two distinct cards with a **Provisional ribbon**, no `reference only - not charged` copy on the figures, no feedback textarea with a bounded character counter and persistent confirmation, and no AI `no settlement` badge.

## What the prompt asks for

- Present PVY and blackleg as two separate entries, each with its own profile, never collapsed.
- Mark both clearly as provisional / research in progress wherever they appear.
- Explain the relationship with late blight: late blight active, PVY and blackleg informational until implemented.
- Never invent a loss, treatment charge or resistance penalty for a provisional disease.
- If a loss is claimed anywhere it must be real and settled; otherwise say `not yet simulated`.
- Keep scouting able to surface each entry honestly.
- Guided Farm: secondary field line, Inbox only for real events, encyclopedia entries, a learning suggestion.
- Manual: More Tools -> Crop protection pest list, scout form with a provisional tag, encyclopedia, history.
- AI cockpit: resolution trace showing late blight active and two provisional entries, plus a `no settlement` badge.
- Feedback control bounded to a stated maximum with a live character counter and a confirmation that stays until dismissed.
- Every reference figure labelled `reference only - not charged`; no disease id, code or JSON on cards.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or id-led; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two distinct provisional profiles | yes | yes | no | `potato_pvy` and `potato_blackleg` both defined with `provisional: true` (`pests.ts:446-475`); server publishes both (`observation.ts:4478-4512`) |
| Provisional ribbon / research-in-progress word | partial | partial | no | Badge `provisional · no settlement` and suffix `provisional` (`pest-desk.tsx:1530-1532`, `:631-633`); no ribbon block |
| Late blight precedence stated | no | no | no | Engine ordering comment exists (`pests.ts:440-445`); no UI line |
| No phantom loss / charge | partial | partial | no | Spray disabled for provisional with a reason (`pest-desk.tsx:1473-1475`); compare warning (`:1597-1602`); no settlement projection in trace |
| Reference figures labelled `reference only - not charged` | no | no | no | Compare shows cost/efficacy as `catalog profile` (`pest-desk.tsx:1353-1365`); no reference-only label |
| `not yet simulated` phrasing | no | no | no | Not projected anywhere; no loss field at all |
| Scout surfaces provisional as informational | partial | partial | no | Profiles only appear when a crop stand exists (`observation.ts:4478-4490`); no scout tag |
| Feedback control with counter + persistent confirmation | no | no | n/a | No feedback UI projected |
| Encyclopedia cards per disease | partial | partial | no | Records dialog lists records by kind/id (`records-dialog.tsx:82-88`); pest desk has no two-card encyclopedia |
| `No settlement` AI badge | no | no | partial | Decision trace groups by tool/domain (`decision-trace.ts:175-246`); no settlement status |
| Empty state | partial | no | n/a | Generic "No pest profiles apply" (`pest-desk.tsx:605-609`) |
| Accessibility status text + icon | partial | partial | no | Badge carries text, not colour alone (`pest-desk.tsx:1530-1532`) |

## Gaps

- **No encyclopedia cards.** The two profiles are visible only as chips in the Crop protection drawer (`pest-desk.tsx:619-635`), not as distinct cards with host, conditions, reference cost, efficacy and max loss plus a prominent Provisional ribbon.
- **Reference figures are not labelled.** `OptionCard` prints cost and efficacy with `Authority: catalog profile` (`pest-desk.tsx:1353-1365`), not `reference only - not charged`; a player could read $38/acre as a charge.
- **No `not yet simulated` language.** The UI suppresses figures rather than explaining what is unmodelled; the prompt wants an explicit statement.
- **No feedback path.** There is no textarea, character counter or persistent confirmation anywhere in the pest surfaces.
- **Precedence is engine-only.** The comment that PVY/blackleg are appended after late blight (`pests.ts:440-445`) never reaches the player.
- **Scouting has no provisional tag.** The profiles appear by crop stand (`observation.ts:4478-4490`), but a scout result does not mark them informational.
- **AI trace has no no-settlement badge.** `buildDecisionTrace` only knows tool names and domains (`decision-trace.ts:175-246`).
- **Provisional row can still show a cost.** The compare builds a spray option from the profile's cost (`pest-plan.ts:1387-1394`) and only disables the button (`pest-desk.tsx:1473-1475`) - the number appears before the reason.

## Proposed UX

- **Two encyclopedia cards:** `Potato virus Y (PVY)` and `Blackleg`, each with host, conditions, reference cost ($38/$32 per acre), efficacy (55%/50%) and maximum loss (30%/28%), all under a prominent **Provisional** ribbon and a notice: `This disease is modeled provisionally. It may not yet affect your crop. We will never show you a loss we did not simulate.`
- **Field secondary line:** `Other potato risks: PVY (provisional), Blackleg (provisional)` visually quieter than the active late-blight card, with `Late blight takes precedence on potatoes this week.`
- **Reference-only treatment:** every figure inline reads `reference only - not charged`; the compare's provisional spray cost is either hidden or immediately followed by that label; `not yet simulated` replaces any 0% loss.
- **Scout result:** lists an active problem plus an informational provisional list with a `provisional - research in progress` tag; no charge, no resistance, no loss.
- **Feedback control:** a textarea bounded to a stated maximum with a live character counter and an entry name prefilled; `Thanks - your note was recorded` with the sent text stays on screen until dismissed.
- **AI trace:** `Active: late blight. Informational: PVY, blackleg. No settlement applied.` with a static `no settlement` badge.
- **Primary flow:** grow potatoes -> open the encyclopedia -> read two distinct provisional cards -> scout -> see the active late-blight problem and informational list -> send feedback if desired.
- Reuse the **Records** directory, **Pest desk**, **scout action dialog**, **AI cockpit** and **inbox** (real events only); no new desk.

## Data and server needs

- Keep the two provisional profiles distinct with their own numbers and flag; already true in `pests.ts:446-475` and forwarded in `observation.ts:4491-4508`.
- Publish a `reference only - not charged` basis on provisional figures and a `not yet simulated` state for losses; today only a boolean `provisional` is published.
- Publish a first-match precedence reason with the resolved active problem.
- Add a feedback endpoint with a stated maximum length and a persistent confirmation id; no such path exists today.
- Publish a `no settlement` status on the model trace for provisional targets.
- Redaction: show disease names, never `potato_pvy`, `potato_blackleg` ids or internal codes.

## Accessibility

- Provisional status is text + icon + pattern, never colour only; each card's accessible name starts with `Provisional -`.
- Keyboard path into each encyclopedia card and the feedback control; the action dialog traps focus and returns (`action-dialog.tsx:264`, `:284`).
- Units and numbers read as words; screen-reader labels `provisional, reference only`.
- No motion is required; the ribbon and no-settlement trace are level 0 static (`global.css:216-233`).
- At 360 px the two cards and reference figures stack with no horizontal overflow, the Provisional ribbon is first in reading order, 44 px targets on entry and feedback controls, and axe is clean with an entry open.

## Player mental model and learnability

- **Prerequisites:** the student grows potatoes and has seen late blight as the active potato problem.
- **Likely misconception:** a listed disease with a cost is a disease that will charge them. The ribbon and reference-only labels correct it.
- **First success:** open the PVY and blackleg cards and see two distinct profiles, each with a Provisional ribbon and reference-only figures.
- **Teaching order:** the two entries -> ribbon -> late-blight precedence -> what a future promotion would change.
- **Safe practice:** scouting surfaces the entries as informational with no loss and no charge.

## Usability risks

- **Expecting a spray to be charged** - prevention: `No treatment is charged for a provisional disease` and no queued spray; recovery: point to the active late-blight card.
- **Seeing the two diseases collapsed** - prevention: each has its own card and name; recovery: reopening from the list shows distinct profiles.
- **Reading reference figures as real losses** - prevention: `reference only - not charged` inline; recovery: no-settlement badge on the AI trace.
- **Wondering why late blight dominates** - prevention: card states precedence; recovery: explanation repeated in the drawer.
- **A reference cost read as a charge** - prevention: never placed where a charged total sits; recovery: potato receipt shows `$0` for provisional entries.
- **Trust risk: a missing loss shown as zero** - prevention: `not yet simulated`; recovery: provisional notice explains what promotion would change.

## Emotional experience and pacing

- **Before:** curiosity about two diseases the player has heard of.
- **During:** trust-building - clear labels, distinct entries, no fake numbers.
- **After:** confidence that the game is honest about what it does not simulate.
- **Peak and ending:** opening the second distinct entry is the peak; checking back for a changelog note is the ending.
- **Feeling to remove:** suspicion that displayed numbers are real charges.

## Juice and feedback moments

- **Provisional ribbon** (level 0): static text-and-pattern ribbon on each card; reduced motion: same; sound: none.
- **No-settlement trace** (level 0): AI trace reads `Active: late blight. Informational: PVY, blackleg. No settlement applied.`; reduced motion: same; sound: none.
- **Promotion note** (level 1): if a disease is later promoted, a journal note explains the change; reduced motion: static note; sound: none.

## Open questions

- Do students read `provisional` as `not real` or as `still being researched`?
- Should reference costs be shown at all if they are never charged?
- How will a future promotion be taught without confusing players who saw the provisional card?

## Acceptance criteria

- [ ] A student sees PVY and blackleg as two distinct entries with distinct profiles.
- [ ] Each is clearly marked provisional wherever it appears.
- [ ] Late blight is the active potato problem and is never shadowed.
- [ ] No phantom loss, charge or resistance is applied for a provisional disease.
- [ ] The UI explains documented versus simulated risk; future promotion is announced.
- [ ] No disease id, internal code or JSON appears on the cards.
- [ ] The feedback field is bounded with a live counter and its confirmation stays until dismissed.
- [ ] Every reference figure is labelled `reference only - not charged` in text; `not yet simulated` replaces 0% loss.
- [ ] The potato receipt names late blight and shows `$0` for PVY and blackleg.
- [ ] At 360 px no overflow, axe clean with an entry open; a test names the no-settlement badge.

## Core dependencies (out of scope)

- Whether PVY and blackleg get live pressure, treatment and settlement paths is engine policy (`src/farmbench/engine/pests.ts` read-only context).
- First-match ordering among potato diseases and the degree-day/threshold/resistance constants are engine data.
- A future promotion and its changelog depend on engine work; the UI only announces what the engine publishes.
