# Conception-to-weaning farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/90-conception-to-weaning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has an accessible tabbed herd page with a reproduction readout, a shared sale-gate banner, mineral withdrawal checks and catalog actions for breed, assist and colostrum, but there is no breeding calendar, pregnancy timeline with gestation day or loss band, no calving pen with dystocia risk and method fees, no newborn tray with hours left, and no weaning card.

## What the prompt asks for

- A breeding calendar of dams with condition, days since service, open or bred, a primary action and a forecast-labelled due date.
- Conception through natural or AI breeding with sire and heat inputs, or a sync protocol that resolves timed AI on its published date at Night.
- A pregnancy timeline: served day, expected calving, current gestation day, loss-risk band, and one marker for which clock decides the birth day.
- A calving pen with dystocia risk and its inputs, the assist window, three methods with fees and outcome bands, and a post-birth card.
- A newborn tray: each calf with hours left, colostrum fed state, withdrawal chip and a feed button, with missed calves accounted for.
- A weaning card with age, weight curve, saleable state and the reason if not.
- A sale ticket listing head, weight, base price, every gate, fees and net, each line marked estimate or settled, with all outlets enforcing identical gates.
- Honest comparison of managed versus neglected reproduction under the same seed, separating technical support from economic viability.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Breeding calendar with condition, days since service, action | no | no | no | The breeding tab is a readout of at most three rows (`animals-desk.tsx:1980-1986`, `herd-plan.ts:280-301`, `:362-405`); no calendar or primary action per dam exists |
| Breed with fee, conception band, sire picker | partial | partial | no | `Breed a herd` is a catalog action (`action-catalog.ts:446-455`) opening the generic form; no fee or conception band preview is shown |
| Sync protocol with its published AI date | partial | partial | no | `schedule_sync_protocol` with a protocol select (`action-catalog.ts:489-494`, `action-fields.ts:810-818`); the AI date is not shown before booking |
| Pregnancy timeline with gestation day, loss band, birth authority | no | no | no | `ReproTimeline` shows breeding status, days bred, calving due and lactation day only (`animals-desk.tsx:594-627`, `herd-plan.ts:362-405`); no gestation day, loss band or authority marker |
| Calving pen with dystocia risk, assist window, methods and fees | no | partial | no | `Assist a birth` offers method and operator inputs (`action-catalog.ts:466-476`); no risk inputs, window, fee or outcome bands are shown, though the engine models them (`care.ts:790`, `livestock-breeding.ts:37-46`) |
| Newborn tray with hours left, fed state, withdrawal | partial | partial | no | `Feed colostrum` takes calves and litres (`action-catalog.ts:456-464`); the litter panel shows a newborn head count (`animals-desk.tsx:1287-1325`); no per-calf hours or fed/not-yet-measured state |
| Weaning card with growth and saleable reason | no | partial | no | No weaning surface exists; growth tools are Manual only (`get_herd_status`, `foundation.ts:137`) |
| Sale ticket with all gates, price, net, estimate vs settled | partial | partial | no | `SaleGateBanner` lists each gate in engine order with remedy actions (`sale-gate-banner.tsx:36-104`, `herd-plan.ts:842-948`) on the herd page and sell tab (`animals-desk.tsx:1890-1895`, `:2010-2016`); the ticket lines live on the Settlement desk |
| Season summary separating technical and economic | partial | partial | partial | The season recap is score, weather and pasture (`season-recap.tsx:51-130`); no reproductive tally |
| Warnings: calving due, dystocia, newborn window, withdrawal | partial | partial | no | Care-due chips (`animals-desk.tsx:2135-2148`) and herd alerts (`:1723-1740`); no calving-window or colostrum warning |
| Plain-language rejections with next action | partial | partial | no | Generic error rendering in `action-dialog.tsx`; breeding and calving codes have no `language.ts` entries |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No breeding calendar.** Dams are only visible one herd at a time inside a tab, with no condition gate, service window or next action.
- **No conception preview.** The breed action shows neither the fee, the conception band, nor the sire's effect.
- **The protocol date is invisible.** `schedule_sync_protocol` books timed AI, but the published date and the "resolves at Night, not next Night" rule are never shown.
- **No gestation day or loss risk.** The timeline stops at days bred and a due day; the engine's gestation windows and loss probability (`livestock-breeding.ts:37-46`, `:368-390`) are unseen.
- **No birth-day authority marker.** Nothing says which clock decides the calving day, so a caller-supplied value and the species authority look equivalent.
- **No calving pen.** Dystocia risk, its inputs, the assist window and the three method fees are engine-side only, and the assist action is a bare form.
- **No newborn tray.** There is no per-calf row, no hours left, no "fed / not fed / not yet measured" distinction and no missed-calf accounting.
- **No weaning card,** so the sale ticket is reached without the growth story that justifies it.
- **The sale ticket is split.** Gates are on the Animals desk, net lines on Settlement; a student must hold both screens in mind.
- **No calf-crop comparison** in the season summary.

## Proposed UX

- **Animals desk gets a Reproduction band above the herd board:** a **Breeding calendar** (dams as rows: name/tag, condition band, days since service, open/bred, next action), a **Newborn tray**, and a link into each herd's breeding tab.
- **Breeding calendar row:** the dam's condition as a band word, days since service, status as word plus icon, and one primary action - **Breed**, **Book protocol**, **Assist** or **Feed colostrum** - chosen by state.
- **Breed dialog:** method select (natural, AI, sync), sire picker where available, protocol picker showing its AI date, then a preview with the service fee, conception band, the condition gate and cash afterwards.
- **Pregnancy timeline:** a horizontal line - served day, gestation day, expected calving, loss-risk band - with a single labelled marker "birth day decided by: species gestation clock". A caller value the engine will ignore is struck through with the reason.
- **Calving pen drawer:** the dam, dystocia risk with its inputs (sire, dam condition, age), the assist window countdown, three method cards (`jack`, `vet`, `section`) each with fee and outcome band, and a post-birth card with calf count, dam health and recovery.
- **Newborn tray:** one row per calf - hours left in the colostrum window, a state chip (fed, not fed, not yet measured), a withdrawal chip, and a **Feed** button with litres bounded by the reserve and a calf multi-select.
- **Weaning card:** age, weight curve against the species target, a saleable verdict with the reason when not, and a **Prepare sale** button that opens the ticket.
- **Sale ticket:** one dialog with head, weight, base price, every gate with pass/fail and release day, fees, and a net line marked estimate, then settled on the receipt.
- **Primary flow:** calendar -> breed with preview -> timeline -> calving pen at the window -> newborn tray -> weaning -> sale ticket -> settled cash.

## Data and server needs

- Publish per-dam gestation day, expected calving, loss-risk band and the birth-day authority from `livestock-breeding.ts:37-46`, `:68-90`, `:368-390`.
- Publish dystocia risk and its inputs plus the assist window per herd (`care.ts:790`, `livestock-husbandry.ts:32`).
- Publish per-calf newborn rows: id, hours left, colostrum state, withdrawal, instead of a single `newbornHead` count (`herd-plan.ts:67`, `animals-desk.tsx:1290-1292`).
- Publish the sync protocol's AI date and resolution rule from `advanced-reproduction.ts:21`.
- Unify the sale gate list (`herd-plan.ts:842-948`) with the ticket lines from the Settlement desk so one dialog shows gates, fees and net with estimate/settled markers.
- Add breeding, calving and colostrum codes to `language.ts` with next-action copy.
- Add a reproductive section to the season recap input (`game/season-recap.ts:48-66`).

## Accessibility

- Keyboard: calendar -> dam -> action -> confirm; the calving pen traps focus and restores it on close (`animals-desk.tsx:1898-1941`, `action-dialog.tsx:217-230`).
- No colour-only status: pregnant, open, due, at-risk and withdrawal each carry an icon and a word.
- Units: days, litres, calves, kg, cents - tabular figures.
- The pregnancy timeline has a text summary; reduced motion removes calf-count animation; sound is opt-in.
- 360 px: the breeding calendar, calving pen and newborn tray stack to one column with no horizontal overflow; 44 px targets on the assist methods and the feed button.
- Axe must be clean on the Animals desk and with the calving pen open; each status chip's accessible name includes its word ("bred", "due in 6 days", "window closing"), not only its icon.
- 8th-grade copy with conception, gestation, dystocia, colostrum and weaning explained on first use.

## Player mental model and learnability

- **Prerequisites:** animals mate, carry young, give birth, and nurse; calves grow and can be sold.
- **Likely misconception:** "a bred dam is a weaned calf". Conception, gestation loss, difficult births, colostrum and growth can each break the chain; the timeline must show each link with its risk band, and the first loss must be explained at the link where it happened.
- **First success:** a healthy calf born and fed colostrum in time.
- **Teaching order:** breeding, conception, gestation, calving assist, colostrum, weaning and sale.
- **Safe practice:** practice herd; services are previewed; an assist is confirmed with fees; a sale is previewed.

## Usability risks

- **The player expects AI to resolve the next Night** - prevention: the published AI date is on the calendar; recovery: an alert explains a delayed resolution.
- **A loss is attributed to the wrong stage** - prevention: the timeline marks the stage where a loss occurred with its cause; recovery: the history shows each stage's outcome.
- **Caller inputs are assumed to control gestation** - prevention: the timeline labels the authority that sets the birth day; recovery: the card explains why a caller value was ignored.
- **A sale gate is missed** - prevention: the ticket shows every gate before cash; recovery: the refusal names the release day.
- **A mortality stub is mistaken for the real engine** - prevention: the summary cites the live path the game uses; recovery: no UI death is shown without a journal cause.
- **A due window with no date is read as never due** - prevention: the timeline shows the window and the deciding authority, and says "date not yet set" rather than blank; recovery: the calving pen opens when the window starts.
- **A newborn with no colostrum reading shows as fed** - prevention: three states (fed, not fed, not yet measured) with hours left; recovery: the feed action records litres and calves.
- **The assist button is disabled with no visible reason** - prevention: the reason (not in the final week, no vet, no cash for the fee) is written beside the methods; recovery: the line links to the fix.

## Emotional experience and pacing

- **Before:** hopeful planning, a herd to bring around.
- **During:** a long attentive middle, sharp at the birth, tender at the calf.
- **After:** pride at weaning; honest grief at a loss.
- **Peak and ending:** the first weaned saleable calf is the peak; the calf-crop tally is the ending. Remove the feeling of randomness: every outcome shows its cause and the next lever.

## Juice and feedback moments

- **Conception confirmed** (level 2): the dam row flips to bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **Calf born** (level 3): the newborn row appears in the tray and the pen settles; reduced motion: static row; sound: a soft calf call, opt-in.
- **Colostrum fed** (level 2): the calf row turns fed with a short glow; reduced motion: static; sound: none.
- **Weaned sale ticket** (level 3): the net counts to its final value; reduced motion: final ticket; sound: a coin settle, opt-in.

## Open questions

- Should the gestation timeline show the exact birth day or a due window?
- Should a lost calf appear as an individual or as a count at standard detail?
- How much of the breeding method choice (natural, AI, protocol) belongs before the first calving?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Breeding shows the condition gate, fee and conception band before commit.
- [ ] A protocol's AI date is shown exactly and not implied to resolve the next Night.
- [ ] The pregnancy timeline names the single authority that sets the birth day.
- [ ] Dystocia risk is visible with the assist window, method fees and outcome bands before an assist is confirmed.
- [ ] A newborn shows hours left in the colostrum window, and a missed calf is accounted for with its effect.
- [ ] Copper or treatment withdrawal blocks the correct sale outlets with the release day.
- [ ] Every sale outlet enforces the same gates, rejects caller prices, and posts cash once.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON, herd id or lot id appears on the Animals desk; dams read by name and tag, and an id is secondary text only.
- [ ] Method, sire, protocol, outlet and calves are pickers or selects; litres are bounded by reserve and defaulted; head, weight and price are read-only engine values.
- [ ] Each preview shows the current state (condition, gestation day, hours left, cash) beside the choice, and the deal - fee, conception band, assist risk, sale net - before commitment.
- [ ] Every action ends in an in-dialog receipt with `Do another`; a sale refusal names the failing gate and its release day.
- [ ] A calf with no colostrum reading is worded "not yet measured", never shown as fed or as zero hours.
- [ ] The desk and calving pen render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a protocol booking shows its published AI date and does not resolve the next Night, and a sale with an active withdrawal is refused with the release day.

## Core dependencies (out of scope)

- Conception probability, dystocia risk, gestation and birth processing, colostrum window and mortality inputs, growth curves, sale gates and NAV are engine-owned; the UI displays their results.
- The `mortalityCheck` compatibility stub with no live caller (C-01) is an engine issue; the UI relies on the live `dailyMortality`/colostrum path and never presents the stub as the mortality engine.
