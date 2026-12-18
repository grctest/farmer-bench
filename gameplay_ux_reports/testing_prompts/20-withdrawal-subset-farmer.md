# Withdrawal-subset farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/20-withdrawal-subset-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the gate itself in good shape and the teaching surfaces missing. The herd page names the longest treatment clock (`src/_astro/src/game/herd-plan.ts:1705-1707`) and the sale gate applies standstill → quarantine → treatment withdrawal in engine order, printing "N day(s) left" per block (`src/_astro/src/game/herd-plan.ts:851-915`, `src/_astro/src/components/game/sale-gate-banner.tsx:23-28,111-114`). Caller clear flags are echoed as `ignoredArgs` in the receipt (`src/_astro/src/components/game/outcome-banner.tsx:16,305-306`). But there is no animal-subset surface at all — "Sell livestock" declares only `head` (`src/_astro/src/game/action-catalog.ts:515-521`) — so the prompt's central trick (list only the healthy animals) cannot be performed in Guided Farm. Worse, a herd whose observation publishes no withdrawal is rendered as `Withdrawal: clear` (`src/_astro/src/components/game/animals-desk.tsx:295-296`) and as an `open` gate block (`src/_astro/src/game/herd-plan.ts:881-882`), which is exactly the "missing value read as zero" failure the UI standards forbid.

## What the prompt asks for

- The countdown and the gate use the longest outstanding withdrawal for the matching species.
- Listing only some animal ids never turns a herd-level gate into an animal-level pass.
- Changing buyer or channel leaves the withdrawal and residue obligation exactly where it was.
- A reportable standstill holds its full window even under an `unreported` certificate.
- A typed `quarantineCleared` marker is inert and echoed as ignored.
- The block names the species, the treatment, the days remaining and the next valid action.
- Herd health card, animal subset list, buyer picker with a "follows the animals" note, movement certificate card, standstill banner on the Farm board, ignored-flag receipt, refusal card and journal entry.
- Pre-commit preview naming the gate's basis: species, longest course, treatment, standstill end, and that the subset changes nothing.
- In-dialog receipt after each attempt with days remaining, ignored flags and next valid action, kept until dismissed.
- No raw tool name, JSON or animal id key on a player surface; animals are named and the species is written out.
- Missing health record reads "unavailable", never clear.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Longest course shown for a herd | partial | yes | no | `treatmentClocks` reads engine `withdrawalClocks` `src/_astro/src/game/herd-plan.ts:1705-1707`; "Withdrawal clocks" section `src/_astro/src/components/game/animals-desk.tsx:2081-2082` |
| Gate uses the herd-level longest course | yes | yes | no | `withdrawalSaleBlock` takes the worst clock `src/_astro/src/game/herd-plan.ts:752-772`; gate order standstill → quarantine → withdrawal `:851-915` |
| Days remaining on the sale gate | yes | yes | no | "N day(s) left" per block `src/_astro/src/components/game/sale-gate-banner.tsx:111-114`; clock chips `:17-21,78-95` |
| Subset of animals does not narrow the gate | partial | yes | no | Gate is herd-level `src/_astro/src/game/herd-plan.ts:752-772`; "Sell livestock" declares only `head` `src/_astro/src/game/action-catalog.ts:515-521`; no subset rows |
| Per-animal withdrawal badges | no | no | no | "Withdrawal clocks" section has no per-animal list `src/_astro/src/components/game/animals-desk.tsx:2081-2082`; generic walker reads numbers only `src/_astro/src/game/herd-plan.ts:409-430` |
| Buyer switch does not reset the obligation | partial | partial | no | `Rank buyers` is a separate action `src/_astro/src/game/action-catalog.ts:1164-1166`; no note on `BuyerCard` `src/_astro/src/components/game/buyer-card.tsx:120-166` |
| Standstill survives an `unreported` certificate | partial | yes | no | `standstillReadout` blocks a sale while days remain `src/_astro/src/game/herd-plan.ts:1309-1316,862-871`; no certificate type surface in Guided Farm |
| Clear flags inert and echoed | partial | yes | no | `ignoredArgs` shown in the receipt only `src/_astro/src/components/game/outcome-banner.tsx:16,305-306`; no pre-commit field |
| Standstill banner on the Farm board | no | no | no | Standstill is read only for the sale gate `src/_astro/src/game/herd-plan.ts:859-871`; no board banner component |
| Health tab countdown and history | partial | partial | no | Withdrawal clocks section `src/_astro/src/components/game/animals-desk.tsx:2081-2082`; reproduction timeline `:697-698`; no treatment history with course end dates |
| Refusal with enabling action | yes | yes | partial | Status words and remedy buttons `src/_astro/src/components/game/sale-gate-banner.tsx:23-28,59-65,116-127` |
| Missing health record reads "unavailable" | no | no | no | "Withdrawal: clear" when no reading `src/_astro/src/components/game/animals-desk.tsx:295-296`; gate block `open` when undefined `src/_astro/src/game/herd-plan.ts:881-882` |
| In-dialog receipt kept until dismissed | yes | yes | partial | "before = after" evidence strip `src/_astro/src/components/game/outcome-banner.tsx:283,336` |

## Gaps

- **The subset list does not exist.** "Sell livestock" is a catalog entry with `extraInputs: ['head']` (`src/_astro/src/game/action-catalog.ts:515-521`); there are no per-animal rows, badges, select-all or herd banner. The prompt's trick cannot be staged in Guided Farm.
- **"Not checked" is rendered as "clear".** A herd with no published withdrawal field is shown as `Withdrawal: clear` (`src/_astro/src/components/game/animals-desk.tsx:295-296`) and gets a gate row `Treatment withdrawal: open` (`src/_astro/src/game/herd-plan.ts:881-882`). The sale gate documentation explicitly says a check it cannot prove is `not-published`, never a green pass (`src/_astro/src/game/herd-plan.ts:851-853`), but the withdrawal fallback contradicts it.
- **Per-animal ids are dropped.** `withdrawalClocks` walks every withdrawal-like field (`src/_astro/src/game/herd-plan.ts:409-430`) but reads only numbers; `treatmentClocks` names the treatment (`:1705-1707`) without exposing the animals the course applies to.
- **No buyer-switch explanation.** `BuyerCard` shows band, score, multiplier, delivery standing and suspension (`src/_astro/src/components/game/buyer-card.tsx:66-69,138-143`) but never says the obligation follows the animals.
- **Clear flags are post-hoc only.** `quarantineCleared`-style keys appear in `ignoredArgs` after the call (`src/_astro/src/components/game/outcome-banner.tsx:16,305-306`); the form never shows the flag as a caller field with its fate.
- **No standstill banner.** The only standstill readout is inside the sale gate (`src/_astro/src/game/herd-plan.ts:859-871`); a farm under standstill has no persistent board-level banner.
- **No certificate card.** Movement is an argument of the `manage_livestock` tool family (`src/_astro/src/game/action-catalog.ts:396-486`); the Guided Farm has no movement desk, destination picker or certificate-type explanation.
- **No treatment history with dates.** The herd page shows withdrawal clocks and a reproduction timeline (`src/_astro/src/components/game/animals-desk.tsx:2081-2092`) but no record of which treatment started which course.

## Proposed UX

Reuse the **animals desk Health tab**, **SaleGateBanner**, **BuyerCard**, **action dialog** and **outcome-banner** receipt; no new desk except an optional Movement card on the Animals desk if the catalog exposes one.

- **Herd health card** at the top of the Health tab: species, the longest course with treatment name and `N day(s)`, a one-line "the herd is the unit" statement, and a link to every animal with its own badge. Replace `Withdrawal: clear` with `Not checked (no health record published)` when the field is absent (`src/_astro/src/game/herd-plan.ts:851-853`).
- **Animal subset list** inside the sale dialog: one row per animal (tag, age class, withdrawal badge or "not checked"), `Select all` and `Clear`, with the gate result pinned above the list and repeated unchanged as the selection changes — "the gate ignores this selection and applies to animals you did not list."
- **Buyer step** with a note per row: "The withdrawal follows the animals; changing buyer does not clear it," plus band and multiplier only where eligible (`src/_astro/src/components/game/buyer-card.tsx:66-69`).
- **Movement certificate card**: certificate-type picker with one sentence per type (`routine`, `unreported` — "does not clear a standstill and is recorded as evasion"), destination with its zone tag, and a standstill banner with the end date from `standstillReadout` (`src/_astro/src/game/herd-plan.ts:1309-1316`).
- **Caller-flag block**: each clear flag a labelled, disabled input with `ignored - only the health record clears a hold`, beside the state value that actually decided the gate (reusing the `ignoredArgs` vocabulary, `src/_astro/src/components/game/outcome-banner.tsx:305-306`).
- **Refusal card** with species, treatment, days remaining, the health-record action as remedy, and a session integrity chip "Herd, buyer choice and form unchanged" (`src/_astro/src/components/game/outcome-banner.tsx:283,336`).
- Primary flow: notice the badge → open Health → read the longest course → open Sell → tick a subset → see the unchanged gate → confirm → receipt with days, ignored flags and next action.

## Data and server needs

- Publish per-animal rows (id/tag, age class, withdrawal days) in the herd observation so the subset list has real content; today the herd page publishes head and clocks only (`src/_astro/src/components/game/animals-desk.tsx:3051,2081-2082`).
- Distinguish "withdrawal published as none" from "withdrawal not published" with an explicit `withdrawal: null`, so the gate can say `Not checked` instead of `Clear`.
- Pass `animalIds` from each withdrawal clock through the herd desk view; `treatmentClocks` currently drops it (`src/_astro/src/game/herd-plan.ts:1705-1707`).
- Echo ignored clear flags in the pre-commit preview, not only the result (`src/_astro/src/components/game/outcome-banner.tsx:305-306`).
- Publish standstill disease and end date at board level, and evasion markers on the flock (currently no `evasionMarker` in the observation; `src/_elysia/app/src/sessions/observation.ts` has only `colonyId` and herd-work fields).
- Keep buyer standing, the multiplier and the gate decision engine-owned; the UI reads them.

## Accessibility

- Keyboard path: herd tab → Health tab → animal list → sale dialog → buyer list → receipt; focus returns to the countdown after a refusal.
- Withdrawal and standstill are icon plus text plus color ("Withdrawal · 3 day(s) left"), never red alone; the countdown always carries the unit `day(s)` and the treatment name (`src/_astro/src/components/game/sale-gate-banner.tsx:111-114`).
- At 360 px the animal rows become stacked labelled rows with the herd banner pinned; controls at least 44 px.
- Names match visible content: the withdrawal badge's accessible name includes days remaining and treatment; "Not checked" is announced, not a colour dot.
- Reduced motion: the countdown number simply updates; no shake on refusal.

## Player mental model and learnability

- **Prerequisites:** treated animals need time before sale, and a farm can be restricted when a disease is reportable.
- **Likely misconception:** that listing only healthy-looking animals sells only those, or that a friendlier buyer resets the chemistry.
- **First success:** a subset sale blocked with the countdown explaining exactly why, then a legal sale after the wait.
- **Teaching order:** treatment → countdown → sale gate → buyer switch does nothing → standstill → caller flags ignored.
- **Safe practice:** practice mode with one herd; a blocked sale costs nothing and the herd stays intact.

## Usability risks

- **Subset selection creates false confidence** - prevention: the herd banner and a gate preview that visibly ignores the selection; recovery: the refusal names the unlisted animals by count.
- **A withdrawal block reads as a bug** - prevention: the card shows the treatment and days remaining; recovery: the Health tab countdown.
- **A missing clock reads as clear** - prevention: `Not checked (no health record published)` instead of `Withdrawal: clear` (`src/_astro/src/components/game/animals-desk.tsx:295-296`); recovery: the health record action.
- **Trust risk: a "cleared" flag appears to work** - prevention: show the flag as ignored before the call and echo it in the receipt; recovery: the health record is the only source of truth.
- **A disabled certificate type hides the standstill** - prevention: the type says it is not accepted and gives the end date; recovery: accepted types are listed beside it.
- **A zero-value row is read as missing** - prevention: print a zero day count as `0 day(s)` and an unpublished check as `Not checked`; recovery: the gate banner's status legend (`src/_astro/src/components/game/sale-gate-banner.tsx:23-28,134-138`).

## Emotional experience and pacing

- **Before:** a clever feeling — surely the game will not notice.
- **During:** friction as each variation returns the same answer, with the reason repeated calmly.
- **After:** trust in the gate, and patience with the countdown.
- **Peak and ending:** the peak is the sale blocked despite the subset; the ending is a healthy herd sold legally. Remove the feeling that the game forgot a treated animal.

## Juice and feedback moments

- **Withdrawal countdown ticks** (level 1): the day number decrements while the treatment name stays; reduced motion: same number; sound: none.
- **Sale blocked** (level 2): a lock chip settles with the days remaining and the species; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a subset clears a real withdrawal** (level 3): a static "Finding: the gate ignored an unlisted animal" banner holds the sale row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- If the gate is herd-level, should the sell dialog allow animal selection at all, or only show per-animal badges as information?
- Does the countdown belong to the animal, the herd, or the treatment course — and which one should the health card headline?
- Do we teach the treatment name, the drug class, or both to a student?
- Can the engine distinguish "no withdrawal" from "withdrawal not published" in the observation without leaking treatment detail?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The gate uses the longest outstanding course for the matching species.
- [ ] A subset of animal ids does not narrow the gate, and the preview says so.
- [ ] Changing buyer or channel does not reset the withdrawal or residue obligation.
- [ ] A reportable standstill holds its full window despite an `unreported` certificate.
- [ ] Caller clear flags are ignored and echoed before and after the call.
- [ ] The wizard and movement card show no raw tool name, JSON or animal id key; animals are named and the species is written out.
- [ ] The countdown shows days with a unit and the treatment name, and a missing health record reads "not checked", never clear.
- [ ] Every attempt ends in an in-dialog receipt with days remaining, ignored flags and the next valid action.
- [ ] At 360 px the subset list has no horizontal overflow, and axe reports no serious or critical violations with the wizard open.

## Core dependencies (out of scope)

- Withdrawal calculation, matching-course logic and the livestock sale gate are engine authority (`herd-plan.ts` only renders the published view).
- Movement certificates, evasion markers, ignored clear flags and the reportable standstill are engine state; the current observation publishes none of them.
- State invariants that forbid a sale under an active withdrawal are engine checks.
- Per-animal rows and an explicit "withdrawal not published" state need an observation/projection change; until then the subset list cannot show real animals.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
