# Withdrawal subset - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/20-withdrawal-subset-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd health tab already lists every withdrawal clock, the sale block names the longest one and the gate publishes `WITHDRAWAL_ACTIVE` versus `COHORT_MIXED_WITHDRAWAL`, but there is no animal subset list, no herd-level banner that selection does not narrow the gate, no buyer note, no movement certificate card, no ignored-flag receipt and no standstill banner.

## What the prompt asks for

- The countdown and the gate use the longest outstanding withdrawal for the matching species.
- Listing only some `animalIds` must not turn a herd-level gate into an animal-level pass.
- Changing buyer or channel leaves the withdrawal and residue obligation exactly where it was.
- A reportable standstill holds for its full window even under an `unreported` certificate.
- A typed `quarantineCleared` marker has no effect and is echoed as ignored.
- The block names the species, the treatment, the days remaining and the next valid action.
- A herd health card with the withdrawal badge, species, causing treatment, days remaining and a link to every animal.
- An animal subset list with a per-animal badge and a herd-level banner saying the gate applies regardless of selection.
- A buyer picker whose cards note that the obligation follows the animals, not the buyer.
- A movement certificate card with type, destination and a standstill banner when the farm is restricted.
- An ignored-flag receipt with one row per caller key and the state value that actually decided the gate.
- A refusal card with the rule, species, days remaining and enabling action, plus a journal line per attempt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Longest course wins | partial | yes | partial | Group courses keep the longest outstanding remainder (`livestock-cohorts.ts:1844-1858`); `herdWithdrawalClocks` sorts longest first (`observe-views.ts:3343-3376`); `saleBlock` shows the worst clock (`herd-plan.ts:630-651`) |
| Subset does not narrow | no | partial | partial | Per-animal scope filters group records by id intersection (`livestock-cohorts.ts:1834-1840`) and scoped individuals return `WITHDRAWAL_ACTIVE` (`livestock-cohorts.ts:1886-1905`); the guided sale form has no subset list at all |
| Buyers do not reset chemistry | no | partial | partial | The withdrawal gate reads herd state, not a buyer (`livestock-sale-gate.ts:653-671`); the livestock sale exposes no buyer picker, only the auction's internal ladder (`registry-livestock-depth.ts:268`) |
| Standstill survives an `unreported` certificate | no | partial | partial | The standstill branch precedes the evasion branch (`livestock-movements.ts:298-368`); `HerdObservation.standstill` is declared (`observe.ts:1300`) but no projection fills or renders it |
| Caller clear flags inert and echoed | partial | yes | partial | `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:83-91`) are returned as `ignoredArgs` (`registry-livestock-followups.ts:383-390`); the journal prints raw details (`GameScreen.tsx:434`) |
| Teachable no with species, treatment, days | partial | partial | partial | The refusal carries `withdrawalTicksRemaining`, `blockingTreatmentId` and `withdrawalCause` (`registry-livestock-sales.ts:1428-1455`); `SaleBlockBanner` prints a reason and days only (`animals-desk.tsx:299-313`) |
| Herd health card | partial | partial | partial | The Health tab shows the block, health rows, clocks and alerts (`animals-desk.tsx:711-721`); no species or treatment name beyond clock labels |
| Animal subset list | no | partial | no | `animalIds` is an optional tool argument; no guided component lists animals with badges |
| Buyer picker note | no | no | no | No livestock buyer card exists; grain standing lives in `market-depth.tsx:247` |
| Movement certificate card | no | partial | partial | `manage_livestock action:movement` exists in the tool catalog (`livestock.ts:97`) but has no guided action (`action-catalog.ts` has only `quarantine`) |
| Ignored-flag receipt | partial | partial | partial | `ToolEnvelopeSummary.ignoredArgs` exists (`protocol.ts:1206`); no two-column receipt shows the deciding state |
| Refusal card and journal line | partial | partial | partial | `OutcomeBanner` explains `WITHDRAWAL_ACTIVE` and `COHORT_MIXED_WITHDRAWAL` (`language.ts:25-26`); no rule sentence or enabling action |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- `animals-desk.tsx:711-721` shows a flat "Withdrawal clocks" table; a herd under two overlapping courses has no "longest wins" ordering visible, and the treatment name is only whatever the clock label happens to say.
- No animal subset list exists, so a player can neither see per-animal withdrawal badges nor be told that the gate ignores the selection.
- The `COHORT_MIXED_WITHDRAWAL` distinction is only a code fallback in `language.ts`; the herd page does not say "some animals are still in withdrawal" with names.
- `HerdObservation.standstill` (`observe.ts:1300`) is declared but never populated, so no standstill banner can be built from the observation today.
- The movement certificate action is Manual-only; the guided Animals desk has no movement card and no certificate-type explanation.
- `ignoredArgs` from the movement tool is printed in the raw journal but never reconciled against the state that decided the gate.
- There is no buyer note anywhere because livestock sales have no player-chosen buyer; the auction picks from an internal ladder (`registry-livestock-depth.ts:268`).
- `language.ts:3-31` has no entry for `WITHDRAWAL_BLOCKED`, `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK` or `CERTIFICATE_REQUIRED`, so those refusals fall back to words-from-code.

## Proposed UX

- **Herd health card (Animals > Health):** a top band with the species, the treatment that owns the longest clock, "N day(s) remaining" and a link "View the M animals". A second line reads "Gate basis: herd-level - listing animals does not narrow it" whenever more than one clock or any animal-scoped clock exists.
- **Animal subset list (sale dialog):** each row is an animal id with a withdrawal badge ("under withdrawal - 6 d") or "clear", plus a herd banner above the list: "This herd has an active withdrawal. You can list animals, but the sale gate checks the herd."
- **Buyer picker (auction/sale):** each buyer card carries a fixed note, "A withdrawal follows the animals, not the buyer. Switching here changes nothing." where a buyer choice exists at all.
- **Movement certificate card:** a guided "Movement paperwork" action with certificate type as a radio group, each type explained in one sentence ("unreported - does not clear a standstill"), destination, and a standstill banner with the disease, end day and allowed work.
- **Ignored-flag receipt:** after a movement attempt, a two-column table "You sent: quarantineCleared = true | Ignored. Decided by: herd quarantine until day 212".
- **Refusal card:** "Rule: treated animals wait out their withdrawal · Species: dairy cow · Treatment: mastitis course · 6 days remaining · Next: wait, or open the Health tab for each clock", with "Keep my form" and "Open Health tab".
- **Primary flow:** herd card -> withdrawal band -> sale dialog -> subset list -> preview stating the gate basis -> refusal or legal sale ticket -> journal line.
- **Empty state:** "No withdrawal clocks on this herd. Sale is open." with a link to the treatment history.

## Data and server needs

- Populate `HerdObservation.standstill` (`observe.ts:1300`) from `standstillStatus` (`livestock-reportable.ts:285-309`) so the banner can show the disease, days remaining and reportable flag.
- Expose the long course owner (`treatmentId`, `product`, `daysRemaining`) on the herd card; `withdrawalClocks` already carries it (`observe-views.ts:3343`).
- Add the gate's structured refusal fields (`code`, `reason`, `enablingTool`, `blockedIds`, `withdrawalTicksRemaining`, `blockingTreatmentId`) to `PreviewResult.details` (`protocol.ts:1219`).
- Surface `ignoredArgs` beside the deciding state value in the tool result; `ToolEnvelopeSummary` already has the field (`protocol.ts:1206`).
- Add a guided `movement` action to `action-catalog.ts` (the tool exists at `livestock.ts:97`) so the certificate dialog has an entry point.
- Keep the subset list fed by `HerdObservation.withdrawalClocks[].animalIds` (`observe.ts:1317-1326`); no new engine data is required.

## Accessibility

- Keyboard path: herd card -> Health tab -> animal subset list -> sale dialog -> refusal card; focus returns to the countdown after a refusal.
- Withdrawal, standstill and reportable status are icon plus text plus colour, never a red row alone.
- Day counts, species names and treatment names are written out; ticket money carries a currency label.
- Reduced motion: the countdown updates the number in place; no shake on refusal.
- Plain language: "withdrawal" as "the waiting period after treatment before animals can be sold" (`glossary.ts:149-156`), and "standstill" as "a movement pause ordered for a disease".

## Player mental model and learnability

- **Prerequisites:** a treated animal needs time before sale, and a farm can be restricted while a disease is reportable.
- **Likely misconception:** that listing only healthy-looking animals sells only those, or that a friendlier buyer resets the chemistry; the herd-level banner and the persistent countdown correct both.
- **First success:** a subset sale blocked with the countdown explaining exactly why, then a legal sale after the wait.
- **Teaching order:** treatment -> countdown -> sale gate -> buyer switch changes nothing -> standstill -> caller flags ignored.
- **Safe practice:** practice mode with one herd; a blocked sale costs nothing and the herd stays intact.

## Usability risks

- **Subset selection creates false confidence** - prevention: the herd-level banner and a gate result that ignores the selection; recovery: the refusal names the unlisted animals too.
- **A withdrawal block reads as a bug** - prevention: the card names the treatment and days remaining; recovery: the Health tab lists every clock.
- **A buyer switch is assumed to reset the obligation** - prevention: the note on the buyer card; recovery: the receipt shows the same gate result.
- **Trust risk: a "cleared" flag appears to work** - prevention: the ignored-flag receipt always shows it; recovery: the health record is the only source of truth.

## Emotional experience and pacing

- **Before:** a clever feeling - surely the game will not notice.
- **During:** friction as each variation returns the same answer.
- **After:** trust in the gate and patience with the countdown.
- **Peak and ending:** the peak is the sale blocked despite the subset; the ending is a healthy herd sold legally. Remove the feeling that the game forgot a treated animal.

## Juice and feedback moments

- **Withdrawal countdown ticks** (level 1): the day number decrements with the treatment name staying visible; reduced motion: same number; sound: none.
- **Sale blocked** (level 2): a lock chip settles with the days remaining and the species; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a subset clears a real withdrawal** (level 3): a static "Finding: the gate ignored an unlisted animal" banner holds the sale row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- If the gate is herd-level, why allow animal selection in the sell dialog at all?
- Should the countdown belong to the animal, the herd or the treatment course?
- Do we show the treatment name, the drug class, or both to a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The gate uses the longest outstanding course for the matching species.
- [ ] A subset of `animalIds` does not narrow the gate in what the player is told.
- [ ] Changing buyer or channel does not reset the withdrawal or residue obligation.
- [ ] A reportable standstill holds for its full window despite an `unreported` certificate.
- [ ] Caller clear flags are ignored and echoed in the receipt.
- [ ] The refusal names the species, treatment, days remaining and next action.

## Core dependencies (out of scope)

- Withdrawal calculation, matching-course logic and the livestock sale gate are engine authority (`livestock-cohorts.ts:1708`).
- Movement certificates, evasion markers and the reportable standstill are engine state (`livestock-movements.ts`, `livestock-reportable.ts`).
- The list of ignored movement clear flags is engine-owned (`livestock-movements.ts:83`).
- State invariants that forbid a sale under an active withdrawal are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `animals-desk.tsx:711-721` shows a flat "Withdrawal clocks" table; a herd under two overlapping courses has no "longest wins" ordering visible, and the treatment name is only whatever the clock label happens to say.
  - No animal subset list exists, so a player can neither see per-animal withdrawal badges nor be told that the gate ignores the selection.
  - The `COHORT_MIXED_WITHDRAWAL` distinction is only a code fallback in `language.ts`; the herd page does not say "some animals are still in withdrawal" with names.
  - `HerdObservation.standstill` (`observe.ts:1300`) is declared but never populated, so no standstill banner can be built from the observation today.
  - The movement certificate action is Manual-only; the guided Animals desk has no movement card and no certificate-type explanation.
  - `ignoredArgs` from the movement tool is printed in the raw journal but never reconciled against the state that decided the gate.
  - There is no buyer note anywhere because livestock sales have no player-chosen buyer; the auction picks from an internal ladder (`registry-livestock-depth.ts:268`).
  - `language.ts:3-31` has no entry for `WITHDRAWAL_BLOCKED`, `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK` or `CERTIFICATE_REQUIRED`, so those refusals fall back to words-from-code.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
