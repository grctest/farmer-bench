# Mite seasonality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/39-mite-seasonality-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Apiary desk prints a per-hive mite load with its season multiplier ("mites 0.31 · season ×0.9"), and the projection parses a `MiteDynamicsReadout` (accumulated growth, predicted threshold day, treatment-window flag, withdrawal end) into a "Varroa treatment window open" need chip and a withdrawal-need chip (`src/_astro/src/components/game/apiary-desk.tsx:112-119`; `src/_astro/src/game/apiary-plan.ts:29-34`, `:205-216`, `:367-384`). **New finding:** the `get_bee_treatment_guard` read tool does exist in the current tree and returns condemns, withdrawal days remaining and standing hit (`src/farmbench/tools/livestock/bees.ts:23-88`) — the older report's claim that this read does not exist is stale. Still, there is no mite board, trend line, action guide, treatment planner, forced-treatment typed confirm, withdrawal calendar or honey-lot status list; the data is parsed and then mostly dropped by the UI.

## What the prompt asks for

- Mite board: load per hive as a sampled estimate with method, current season band and action guide.
- Trend rising in warm brood-rearing months, stalling in cold months, with treatment dates as markers.
- Treatment planner: efficacy estimate, treatment days, withdrawal days and at-risk honey lots with kg/value before confirm.
- Forced treatment: condemned lots and standing hit previewed, with an explicit typed confirm (Confirm disabled until the word matches).
- Colony impact: uncontrolled mites shown as weakness, lower honey gain and higher winter risk.
- Honey lot list with clean/condemned/in-withdrawal status and reason; condemned lots blocked at sale, clean lots settle.
- Withdrawal calendar per hive with end date and cleared lots.
- In-dialog treatment receipt: mite before/after, withdrawal end, condemned lots line by line.
- Journal alerts at guide crossing and withdrawal end; season recap of timing vs colony/sales outcomes.
- Accessible trend table alternative, tabular figures, typed-confirm focus rules and 360 px layout.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite load with season factor | yes | partial | partial | "Mites … season ×N" fact row (`src/_astro/src/components/game/apiary-desk.tsx:112-119`) |
| Sampled-estimate label + method | no | partial | no | Bare number with multiplier, no estimate label (`apiary-desk.tsx:112-119`) |
| Season band / brood band | no | no | no | Only a raw multiplier; no band or curve (`apiary-desk.tsx:112-119`) |
| Treatment-window need | yes | partial | no | "Varroa treatment window open" need chip (`src/_astro/src/game/apiary-plan.ts:382-384`) |
| Mite trend history | no | no | no | `accumulatedMiteGrowth` and `predictedThresholdDay` parsed, not rendered (`apiary-plan.ts:205-216`, `:328`) |
| Action guide threshold | no | partial | no | No guide line; damage gate exists in engine only (`apiary-plan.ts:29-34`) |
| Treatment planner (efficacy/days/withdrawal) | no | partial | no | Single generic Manage bees action (`src/_astro/src/game/action-catalog.ts:1097-1103`; `src/_astro/src/game/action-fields.ts:415`) |
| Guard preflight (condemns/standing) | no | partial | no | Guard tool exists but no desk panel (`src/farmbench/tools/livestock/bees.ts:23-88`) |
| Forced-treatment typed confirm | no | no | no | Generic dialog acknowledgment only (`src/_astro/src/components/game/action-dialog.tsx:172-219`) |
| Withdrawal calendar / end date | no | partial | no | "Treatment withdrawal · N days left" need chip only (`apiary-plan.ts:367-380`) |
| Honey lot status list | no | partial | no | Storage desk lists generic grain lots with flags (`src/_astro/src/components/game/storage-desk.tsx:167-226`) |
| Colony impact attribution | no | partial | no | Health and winter-risk facts with no mite cause (`apiary-desk.tsx:103-140`) |
| Season recap of timing | no | no | no | Recap apiary block counts colonies/honey/withdrawals (`src/_astro/src/game/season-recap.ts:1001-1035`) |
| No raw ids as labels | no | partial | no | `colonyId` printed verbatim (`apiary-desk.tsx:221`, `:328-330`) |

## Gaps

- **No mite board or trend.** The seasonal curve is never drawn; only today's multiplier appears (`apiary-desk.tsx:112-119`).
- **Parsed dynamics are dropped.** `accumulatedMiteGrowth`, `predictedThresholdDay` and `withdrawalUntilTick` are read into `ApiaryHive` but feed no panel (`apiary-plan.ts:205-216`, `:326-332`).
- **No sampled-estimate wording.** A missing sample simply omits the row instead of saying "no sample this week" (`apiary-desk.tsx:98-119`).
- **No planner or forced path.** One generic manage-bees action; the guard read with condemns/standing hit is not surfaced (`action-catalog.ts:1097-1103`; `src/farmbench/tools/livestock/bees.ts:23-88`).
- **No lot status.** Storage passports carry generic flags, not clean/condemned/in-withdrawal (`storage-desk.tsx:167-226`).
- **No cause attribution.** Mite load, health and winter-risk sit on separate fact lines (`apiary-desk.tsx:103-140`).
- **AI trace has no apiary domain.** Mite calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **Raw ids on the surface.** Colony id printed verbatim (`apiary-desk.tsx:221`, `:328-330`).

## Proposed UX

- **Mites tab** on the Apiary desk: year trend line with the brood-rearing band shaded behind it, the action-guide line, treatment dates as markers and the current point labeled "sampled estimate". Provide a matching table and text summary.
- **Hive mite card.** Load estimate with method/variance, season band in words ("brood season 93%"), trend arrow, next check date and winter-risk band. An unsampled hive reads "no sample this week", with a Sample action.
- **Treatment planner.** Reuse the **action dialog**: efficacy estimate, treatment days, withdrawal days, cost, and a conflict row listing honey lots at risk with kg and value. Confirm shows the post-treatment estimate and withdrawal end date.
- **Forced-treatment dialog.** Condemned lots by weight with the standing hit and an explicit typed confirm (the word shown beside the field; Confirm disabled until it matches; mismatch stated inline; Enter in the field never submits). The primary alternative is "Harvest honey first".
- **Withdrawal calendar.** Per hive: end date, cleared lots and the next saleable day; keep the existing need chip as the summary.
- **Honey lot list.** Lot, kg, grade, status (clean / condemned / in withdrawal) and the reason, with a link to the treatment that caused it; the sale ticket carries a residue block line.
- **In-dialog receipt.** Mite before/after, withdrawal end date and condemned lots line by line, instead of a toast and closed dialog.
- **Season recap.** Treatment dates vs colony strength, honey gain and sales outcome, using only published numbers.
- **Empty state.** "No mite checks yet. Sample a hive to start the trend."

## Data and server needs

- Typed apiary desk slice — currently `unknown` at the wire (`src/_elysia/app/src/protocol.ts:2742`) — exposing mite history, season band, action guide and treatment markers.
- Surface the already-parsed `predictedThresholdDay`, `accumulatedMiteGrowth` and `withdrawalUntilTick` as typed view fields (`src/_astro/src/game/apiary-plan.ts:29-34`).
- Treatment preview with efficacy, days, withdrawal, cost and at-risk lots; expose the guard's `condemns`, `withdrawalDaysRemaining` and `standingHit` to the desk.
- Per-lot honey status with blocking reason and end date; a mite sample history.
- Redaction: treatment product internals and neighbour ids stay behind the desk; show product name and withdrawal days.

## Accessibility

- Trend line has a table alternative and a text summary; season bands labeled, not only shaded.
- Mite load carries unit and estimate label; kg and money tabular; treatment/withdrawal days as numbers plus dates.
- Reduced motion: trend appears complete, never draws itself.
- Typed confirm is a labeled field with the required word in its description; Enter does not submit, Escape cancels with discard guard, focus returns to the hive card.
- 360 px: trend table, planner and lot list stack with no horizontal overflow; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** Varroa reproduce in brood, so warm brood months grow the population; treatments have withdrawal periods.
- **Likely misconception:** "mites are a constant background problem — treat once and forget." The brood band and guide correct it.
- **First success:** a well-timed treatment that drops the load with no honey condemned.
- **Teaching order:** load estimate → season band → treatment → withdrawal → lot states → forced treatment.
- **Safe practice:** Practice mode; the first hive has no honey on.

## Usability risks

- **Mite count read as exact** - prevention: "sampled estimate" with method/variance; recovery: repeated samples show the range.
- **Treating with honey on unnoticed** - prevention: planner lists lots and requires explicit override; recovery: condemned receipt itemized.
- **Withdrawal forgotten at sale** - prevention: lot list and sale ticket carry the block; recovery: countdown visible.
- **Missing seasonal window** - prevention: board shows brood band and "window closing" chip.
- **Status column cut off** - prevention: status word leads the row, sale disabled with "in withdrawal until <date>"; recovery: calendar lists end date.
- **Typed confirm bypassed by Enter** - prevention: only the enabled Confirm button submits; recovery: receipt itemized.

## Emotional experience and pacing

- **Before:** vigilance at the first check.
- **During:** tension reading the curve and choosing a date.
- **After:** satisfaction when load drops and honey stays clean; sober cost when a lot is condemned.
- **Peak and ending:** clean post-treatment harvest; the year recap. Remove the feeling that mites are random.

## Juice and feedback moments

- **Mite sample posts** (level 1): point lands on trend, range shades; reduced motion: point only; sound: none.
- **Treatment applied** (level 2): line drops to new estimate, withdrawal chip starts; reduced motion: final line; sound: soft hive tick, opt-in.
- **Withdrawal ends / clean sale** (level 3, milestone): lot clears, ticket settles; reduced motion: final states; sound: soft chime, opt-in.

## Open questions

- How often should samples be allowed before it becomes a chore?
- Show the brood band to a beginner, or let it be discovered through the trend?
- How harsh should forced treatment be before it stops being an interesting choice?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Mite board shows load, season band and action guide.
- [ ] Mite growth visibly varies with brood season.
- [ ] Treatment reduces mites and starts withdrawal; forced treatment previews condemned lots and standing hit.
- [ ] Condemned lots cannot be sold; clean lots settle; uncontrolled mites weaken colonies.
- [ ] Planner shows efficacy, withdrawal and lots at risk before commitment and ends in a receipt.
- [ ] No sample reads "no sample this week", never zero mites.
- [ ] Typed confirm cannot be bypassed and returns focus on cancel.
- [ ] 360 px, no overflow, axe clean; test names withdrawal timer and condemned-lot block.

## Core dependencies (out of scope)

- Seasonal mite growth, treatment efficacy, withdrawal, lot condemnation and standing are engine-owned.
- The mite alert's seasonality and quality-tool seasonality readout are engine publication; the UI shows a band only from engine data.
- Mite sample history and a per-lot honey status require engine state that is not yet projected to the desk.
- Honey grade and settlement remain engine authority.
