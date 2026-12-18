# Cherry orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/21-cherry-orchard.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an important honesty gap. The Perennials desk already computes bearing status from `yearsToBearing` and shows structure NAV/resale and chill hours, so a cherry block can say "not bearing (N yr to bearing)". What it never says is that the payback is beyond this run and there is no in-run sale path — and the block hub actively misleads by hard-coding "first fruit in year 4 or later" (`perennial-desk.tsx:632`) for a crop that bears in year 5. The refusal copy `NOT_BEARING` is generic ("the tree or vine is not bearing yet", `language.ts:771-772`) and names no bearing year. The notable new finding is that the data to state the horizon truth is already in the view model; only the copy and the disclosure are missing.

## What the prompt asks for

- Scene: acres, training system, age, load against 68%, prune and thin stamps, four yield slots, structure resale, cash and NAV.
- Failures to make legible: prune outside 355–65, thin outside 105–165, overload, bloom frost or a cold winter, a skipped bearing year, a relabel or lien, and a removal.
- First mark: a stamp, load, record, structure condition and ledger line — a notice alone is not a mark.
- Stacking: ×0.85 unpruned, the overload term, the 0.1 biennial correction and the age term inside the clamp.
- Reach: structure NAV, owner hours, other blocks, any fruit lot, liens and the next crop on the field.
- Carry-over: stamps, up to four records, age, condition, resale and an unharvested year.
- Timely notices: overdue prune or thin, the window, block id and severity after 30 days, with the enabling tool.
- Repair at a price: prune, thin, harvest only when bearing, sell, repair or remove once.
- Gates: refused grades stay refused, liens block sales, disposal costs money.
- A horizon card at establishment stating "first harvest in year 5, payback beyond the run, no in-run sale path" that must be read before Confirm enables.
- A wrap-aware prune/thin control, load against 68%, one-touch structure value, and a disabled Harvest that says "juvenile — first crop year 5" in text.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cherry card: age, bearing, load vs 68%, chill toward 1000, lien | partial | partial | no | `blockPlan` age/chill/load/bearing `src/_astro/src/game/perennial-plan.ts:207-347`; no lien chip |
| Horizon card with no in-run sale path, acknowledged before Establish | no | partial | no | `yearsToBearing` gives "Not bearing (N yr to bearing)" `perennial-plan.ts:308-336`; no horizon disclosure |
| Correct year-5 bearing year on the card | no | no | no | Hard-coded "first fruit in year 4 or later" `src/_astro/src/components/game/perennial-desk.tsx:632` |
| Wrap-aware prune 355–65 / thin 105–165 day control | partial | partial | no | `WorkWindowStrip` `src/_astro/src/components/game/work-window-strip.tsx:15,46`; no day input |
| Load vs 68% with overload direction | partial | partial | no | `cropLoad` vs engine target `perennial-plan.ts:260-293`; card copy names the engine target only |
| Structure panel: condition, resale basis, removal release | partial | partial | no | NAV/resale line `perennial-plan.ts:299-305`; remove is generic |
| Four yield slots with advisory entries marked | partial | no | no | `vintageTimeline` `perennial-plan.ts:403`; last five records `perennial-desk.tsx:402-424` |
| Harvest disabled with "juvenile — first crop year 5" | partial | partial | no | Generic `NOT_BEARING` copy `src/_astro/src/game/language.ts:771-772`; no year named |
| Owner-hour capacity card and crew view | partial | partial | no | Workforce panel `src/_astro/src/islands/GameScreen.tsx:1107-1121`; no per-block cap |
| In-dialog receipt with posted stamp for prune/thin/remove | partial | yes | no | Receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043,1129`; no stamp line |
| Refused/liened lot and disposal | no | partial | no | Lien/refusal copy `language.ts:131-136,327-332`; `fruitLots` has no lien field `perennial-plan.ts:431-457` |
| Plan queue has no harvest step until the gate opens | partial | n/a | n/a | Plan tray `src/_astro/src/islands/GameScreen.tsx:1124-1139`; no bearing-aware step |
| Year-boundary stamps, history and structure value | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no structure carry line |

## Gaps

- The horizon truth is absent. `blockPlan` computes `yearsToBearing` (`perennial-plan.ts:308-336`) but nothing states "payback beyond the run, no in-run sale path", and there is no acknowledgement gate on Establish. The one sentence the prompt says must be read before the cost is confirmed has no surface.
- The block hub hard-codes "first fruit in year 4 or later" (`perennial-desk.tsx:632`) — wrong for cherry's year 5. This is a direct trust defect on the card a student reads first.
- Harvest refusal is generic: `NOT_BEARING` reads "the tree or vine is not bearing yet. Wait for its bearing year" (`language.ts:771-772`) and does not name year 5 or the structure value still held.
- Load is engine-target driven (`perennial-plan.ts:269-293`), not a named 68%; the player has no stated target if the engine does not publish one.
- The prune/thin control is a static `role="img"` strip (`work-window-strip.tsx:46`) with no wrap-aware day picker, no arrow stepping and no load preview.
- Fruit lots read only product/quantity/unit/grade/valueCents (`perennial-plan.ts:431-457`) — no lien, buyer reply, refusal or dispose, though a long-run bearing year could create one.
- Yield history is the last five year records (`perennial-desk.tsx:402-424`), not four slots with advisory entries marked.
- Stamps, the ×0.85 unpruned factor, the 0.1 biennial correction and the age factor have no card; `blockPlan` shows no stamp list.
- A disabled care action states no reason in text; availability is only a greyed ribbon row (`field-desk.tsx:468-477` pattern).

## Proposed UX

- **Entry:** Perennials desk → Cherry block card; reuse `blockPlan` lines (`perennial-plan.ts:184-347`) and add a horizon card, not a new desk.
- **Horizon card (at Establish):** "First harvest in year 5. This run ends sooner. Payback is beyond the horizon; there is no in-run sale path." Require acknowledgement before Confirm enables; restate it permanently on the block card and in the structure panel. Source the year from `yearsToBearing` (`perennial-plan.ts:308`), never a literal.
- **Cherry card:** age, bearing status, load against the published target (name 68% when published), chill toward 1000, structure condition and resale, lien chip and the horizon note. Replace the hard-coded year-4 copy (`perennial-desk.tsx:632`).
- **Season dial:** two wrap-split rows for prune 355–65 and thin 105–165, one focusable control with arrow stepping, today's marker and the next open day in text.
- **Care dialogs:** bounded day, per-acre cost, owner hours left, expected load/structure effect and an in-dialog receipt with the posted stamp (`action-dialog.tsx:1043,1129`). Keep the care surface calm (level 1).
- **Structure panel:** condition, resale basis and exactly what removal releases; never imply recovery of establishment cost.
- **Harvest:** disabled with "juvenile — first crop year 5" in text, plus the structure value still held (`language.ts:771-772` needs fruit-specific copy).
- **Plan queue:** no harvest step until the bearing gate opens, and say so on the tray (`plan-tray.tsx`).
- **Empty state:** "No cherry block yet. Establish an orchard for the long term; cherries crop from year five."

## Data and server needs

- Publish `yearsToBearing` on the block observation and use it for every bearing-year statement (`perennial-plan.ts:308-336`); retire the hard-coded year-4 copy (`perennial-desk.tsx:632`).
- Publish the run's remaining years and a "no in-run sale path" flag so the horizon card can be honest without a client-side guess.
- Publish prune/thin stamps, the unpruned, biennial and age factors as labelled engine values.
- Add lien, buyer reply and disposal to the fruit-lot projection for long-run bearing years (`perennial-plan.ts:431-457`).
- Publish per-acre care costs and owner-hour capacity.
- Redaction/privacy: structure value and liens are the player's own; never surface another operator's orchard terms.

## Accessibility

- Keyboard path: field list → cherry card → care action → confirm; the horizon card is announced before the Establish confirm.
- "Harvest in N years" is written in words as well as a number; load, chill, dollars and hours are tabular with units.
- Overdue and not-bearing states are icon plus words, never colour alone (`global.css:216`).
- The wrap dial is one focusable control stepped with arrows; Escape returns focus to the cherry card.
- At 360 px the horizon card and structure panel stack with no horizontal overflow; care buttons stay 44 px targets; axe is serious/critical clean in the establish dialog.
- Reduced motion freezes the structure chart with no flashing on bloom frost; sound is opt-in (`ui-state.ts:85`).

## Player mental model and learnability

- **Prerequisites:** orchards are multi-year assets; some blocks will not bear within a run; structure value is real NAV.
- **Likely misconception:** "good care will make it fruit this year." The horizon card says plainly that the bearing year is beyond the run, so care reads as stewardship of value.
- **First success:** the first prune and thin in-window, seeing the structure value and care record hold.
- **Teaching order:** establish → horizon truth → prune → thin → load → structure value → removal or long-run bearing.
- **Safe practice:** a practice block; the horizon card is always on screen and removal is previewed.

## Usability risks

- **The player feels cheated after investing in a block that cannot bear** - prevention: the horizon card states the payback gap before the first dollar; recovery: the structure panel shows what is still owned.
- **The wrap-around prune window is missed** - prevention: the dial shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Harvest is disabled with no reason** - prevention: state "juvenile — first crop year 5" in text with current age; recovery: show the structure value still held.
- **Removal is expected to recover establishment cost** - prevention: the remove dialog shows resale basis, not cost; recovery: the ledger shows one salvage posting.
- **The horizon is skipped and read as a normal orchard** - prevention: make the card unmissable in Establish and require acknowledgement; recovery: the structure panel restates the gap after establishment.

## Emotional experience and pacing

- **Before:** a deliberate, almost romantic commitment to a long horizon.
- **During:** calm care with the background knowledge that this is for later.
- **After:** quiet satisfaction in a well-kept structure; a pang at the horizon.
- **Peak and ending:** the first prune in its window is a small peak; selling or removing the block is the ending. Remove the feeling of being tricked by the wait — the truth was stated before purchase.

## Juice and feedback moments

- **Block established** (level 2): rows appear and the horizon card settles beside the structure value; reduced motion: static card; sound: a soft planting thud, opt-in (`ui-state.ts:85`).
- **Prune in the wrap window** (level 1): the overdue chip clears and stamps update; reduced motion: static; sound: none.
- **Structure value milestone** (level 3, rare): the NAV panel marks a new tier; reduced motion: static tier; sound: one warm low chime, opt-in. Earned-only policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should a cherry block be offered at all in a standard-length run, or only in a long-horizon mode?
- How can juvenile care be satisfying without a harvest to anchor it, when structure value is the only reward?
- Is structure value a strong enough second reward, or does the block need a mid-run milestone?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The five-year bearing horizon and no in-run sale path are stated before establishment, with acknowledgement.
- [ ] Harvest before the bearing year is refused with the bearing year named in text.
- [ ] The wrap-around prune window is reachable and readable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.
- [ ] No card hard-codes a bearing year other than the engine's published one.
- [ ] Prune and Thin are bounded to wrap-aware windows; each care action ends in an in-dialog receipt.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration (`src/farmbench/engine/perennial-blocks.ts`); the UI only displays published values.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Run horizon, buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
