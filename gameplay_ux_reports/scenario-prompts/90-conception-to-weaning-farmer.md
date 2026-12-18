# Conception-to-weaning farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/90-conception-to-weaning-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk carries a reproduction timeline (open/bred, calving due with days left, lactation day), a lifecycle strip, a newborn count, withdrawal clocks that keep tick labels distinct from days, and an ordered sale gate covering standstill, quarantine and withdrawal with reasons and remedies. Guided Farm exposes breed, colostrum, assist-birth and sync-protocol actions with curated field hints. Missing are the links that make the chain legible: no conception band, no dystocia risk with three method fees and outcome bands, no per-calf colostrum tray with hours left, no growth/weaning curve or saleable state, no sale ticket with estimate/settled gates, and no season split between technical support and economic viability.

## What the prompt asks for

- A herd reproductive state: species, age, condition, health, feed/water cover, breeding status, gestation day, calving risk and neonatal state.
- Conceive well: natural/AI breeding, sire and heat inputs, or a sync protocol resolving timed AI on its published 7-14 day date at Night.
- Carry the pregnancy: gestation tick, loss risk, due-date observations, rebreeding and one authority deciding the birth day.
- Calve safely: dystocia risk for sire and dam, the final-week assist window, jack/vet/section methods, fees, calf loss and dam recovery.
- Care for the newborn: colostrum within two days, minerals, shelter, copper withdrawal and missed calves accounted for.
- Wean and sell legally: growth to saleable, then outlets enforcing identical standstill/quarantine/withdrawal/certificate/deadstock/head-count/price gates.
- Compare managed vs neglected reproduction under the same seed.
- In-dialog receipts with `Do another`; previews with fee, conception band, assist risk, litres and sale gates.
- A newborn with no reading says "not yet measured", never fed or zero hours.
- No raw herd/lot id as a primary label; 360 px and axe clean.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd state: condition, species, head, health | partial | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:779-804` SpeciesHeader; ConditionGauge `:668` |
| Breeding status / days bred | partial | partial | partial | `src/_astro/src/game/herd-plan.ts:367-401` reproTimeline; `src/_astro/src/components/game/animals-desk.tsx:695-727` |
| Gestation day and loss risk band | no | no | no | no gestation-day readout in reproTimeline |
| Single authority for birth day | no | no | no | no authority marker in `herd-plan.ts` |
| Calving due with days left | yes | partial | partial | `src/_astro/src/components/game/animals-desk.tsx:714-719`; `src/_astro/src/game/herd-plan.ts:387-395` |
| Sync protocol with published AI date | partial | partial | partial | `schedule_sync_protocol` `src/_astro/src/game/action-catalog.ts:493-500`; no published date on a card |
| Breed / assist / colostrum actions | yes | partial | partial | `src/_astro/src/game/action-catalog.ts:450-505` with curated hints `:846` |
| Dystocia risk + method fees/outcome bands | no | no | no | no such panel in `animals-desk.tsx` |
| Newborn tray with hours left per calf | no | no | no | only `Newborns` count `src/_astro/src/components/game/animals-desk.tsx:1388-1393` |
| Colostrum fed / not fed / not measured | no | no | no | no tri-state per calf |
| Withdrawal clocks with release day | partial | partial | no | `src/_astro/src/game/herd-plan.ts:409-440`; sale gate `:752-805` |
| Ordered sale gates with reason and remedy | partial | partial | no | `src/_astro/src/game/herd-plan.ts:843-890` standstill/quarantine/withdrawal |
| Weaning growth curve / saleable state | no | no | no | no weaning component |
| Sale ticket with estimate/settled lines | no | partial | no | generic receipt `src/_astro/src/components/game/action-dialog.tsx:1043-1133` |
| Season technical vs economic split | no | no | no | no reproduction section in `src/_astro/src/components/game/season-recap.tsx` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |

## Gaps

- `reproTimeline` (`src/_astro/src/game/herd-plan.ts:367-401`) emits only open/bred, calving due and lactation day; no conception band, loss-risk band, gestation day or birth-day authority is projected, so the first half of the chain is invisible.
- No dystocia panel exists in `src/_astro/src/components/game/animals-desk.tsx`; the `assist-birth` action (`:471-482`) opens a generic form with no final-week window, method fees or outcome bands in the preview.
- Newborns exist only as a count in `LitterPanel` (`:1388-1393`); there is no per-calf tray with hours left, a three-state colostrum reading or a missed-calf accounting.
- `give_colostrum` is not a standalone Guided Farm tool; the `colostrum` action uses `manage_livestock` with `fixedArgs.action = 'colostrum'` (`src/_astro/src/game/action-catalog.ts:460-469`), and litres/calves are curated (`:846`) but the calf list is not a tray with hours remaining.
- No growth curve or weaning card exists; the saleable state cannot be shown.
- The sale gate (`src/_astro/src/game/herd-plan.ts:843-890`) covers standstill, quarantine and withdrawal but not certificate, deadstock, head-count or price gates, and does not mark estimate vs settled lines.
- No season comparison of managed vs neglected reproduction under the same seed.
- Herd ids are primary labels on board rows (`src/_astro/src/components/game/animals-desk.tsx:3050-3053`) - acceptable as secondary text but not named by tag where the prompt asks for it.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`): no conceived/open with reason, live-calf count, calves fed/missed or sale net with each gate.
- The `mortalityCheck` compatibility stub (C-01) is engine-side; the UI must never present it as the live mortality engine.

## Proposed UX

- **Breeding calendar** on the Animals desk: dams with condition, days since service, open/bred status and a due-date column labelled "forecast" where the date is a forecast; a sync-protocol card shows the published AI date before booking and says it resolves at Night, not the next Night.
- **Pregnancy timeline** extends `ReproTimeline`: served day, expected calving, current gestation day, loss-risk band and a single "birth day source" marker so the player sees which clock decides.
- **Calving pen**: dam, dystocia risk with its inputs, final-week assist window, three methods (jack/vet/section) with fees and outcome bands; confirmation shows fee and risk before acting.
- **Newborn tray**: one row per calf with hours left in the colostrum window, three states (fed / not fed / not yet measured), litres given and a withdrawal chip; missed calves stay listed with their survival effect.
- **Weaning card**: age, weight curve, saleable/not with the reason.
- **Sale ticket** reusing `ActionDialog`: head, weight, base price and every gate (standstill, quarantine, withdrawal, certificate, deadstock, head count, price) with pass/fail and a release day on a fail; price read-only; each line marked estimate or settled.
- **Receipts** with `Do another`: conceived/open with reason, live-calf count or loss, calves fed/missed, or sale net with each gate.
- **Season summary** section separating technical support (surviving head, growth) from economic viability (receipts, herd NAV, forced-liquidation value).
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Publish conception band, gestation day, loss-risk band and a birth-day authority marker in the herd view; an unpublished date says "date not yet set" rather than blank.
- Publish dystocia risk inputs, final-week assist window and the three methods with fees and outcome bands.
- Publish per-calf colostrum state (hours left, litres, fed/not fed/not measured) and missed calves; the current projection carries only `newbornHead`.
- Publish growth/weight and saleable state, and extend the sale gate with certificate, deadstock, head-count and price checks plus estimate/settled markers.
- Keep the live `dailyMortality`/colostrum path authoritative; never present the C-01 `mortalityCheck` stub as the engine (`src/_elysia/app/src/redact.ts:47-95`).
- Herd and lot names are published labels; ids remain secondary text.

## Accessibility

- Keyboard: breeding calendar → dam → action → confirm; calving pen traps focus (`src/_astro/src/components/game/office-dialog.tsx:643`).
- No colour-only status: pregnant, open, due, at-risk and withdrawal each carry an icon and word; the sale gate already uses status words (`src/_astro/src/game/herd-plan.ts:98-124`).
- Units: days, litres, calves, kg, cents, tabular figures (`src/_astro/src/components/game/animals-desk.tsx:710-719`).
- Pregnancy timeline has a text summary; reduced motion removes calf-count animation (`src/_astro/src/styles/global.css:216`); sound opt-in.
- 360 px: calendar, pen and tray stack to one column; 44 px assist and feed targets; names match visible status words; axe clean.
- A calf with no colostrum reading says "not yet measured", never fed or zero hours.

## Player mental model and learnability

- **Prerequisites:** animals mate, carry young, give birth and nurse; calves grow and can be sold.
- **Likely misconception:** a bred dam is a weaned calf. Conception, gestation loss, difficult birth, colostrum and growth can each break the chain; the timeline must show each link with its risk band.
- **First success:** a healthy calf born and fed colostrum in time.
- **Teaching order:** breeding → conception → gestation → assist → colostrum → weaning → sale.
- **Safe practice:** practice herd; services previewed; assist confirmed with fees; sale previewed.

## Usability risks

- **The player expects AI to resolve the next Night** - prevention: published AI date on the calendar; recovery: an alert explains delayed resolution.
- **A loss is attributed to the wrong stage** - prevention: timeline marks the stage where it occurred with cause; recovery: history shows each stage's outcome.
- **Caller inputs are assumed to control gestation** - prevention: timeline labels the authority that sets the birth day; recovery: card explains why a caller value was ignored.
- **Trust risk: a sale gate is missed** - prevention: ticket shows every gate before cash; recovery: refusal names the release day.
- **Trust risk: a mortality stub is mistaken for the engine** - prevention: summary cites the live path; recovery: no UI death without a journal cause.
- **A due window with no date reads as never due** - prevention: show the window and authority with "date not yet set"; recovery: pen opens when the window starts.
- **Assist is disabled with no visible reason** - prevention: reason written beside methods; recovery: line links to the fix.

## Emotional experience and pacing

- **Before:** hopeful planning, a herd to bring around.
- **During:** a long attentive middle, sharp at birth, tender at the calf; decision surfaces stay calm.
- **After:** pride at weaning; honest grief at a loss.
- **Peak and ending:** the first weaned saleable calf is the peak; the calf-crop tally is the ending. Remove randomness: every outcome shows its cause and next lever.

## Juice and feedback moments

- **Conception confirmed** (level 2): the dam row flips to bred with a warm pulse; reduced motion: static flip; sound: soft bell, opt-in.
- **Calf born** (level 3): the newborn row appears in the tray and the pen settles; reduced motion: static row; sound: soft calf call, opt-in.
- **Colostrum fed** (level 2): the calf row turns fed with a short glow; reduced motion: static; sound: none.
- **Weaned sale ticket** (level 3): the net counts to its final value; reduced motion: final ticket; sound: coin settle, opt-in.

## Open questions

- Should the gestation timeline show the exact birth day or a due window?
- Should a lost calf appear as an individual or as a count at standard detail?
- How much breeding-method choice belongs before the first calving?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Breeding shows condition gate, fee and conception band before commit.
- [ ] A protocol's AI date is shown exactly and not implied to resolve next Night.
- [ ] The timeline names the single authority that sets the birth day.
- [ ] Dystocia risk, assist window, method fees and outcome bands are visible before assist.
- [ ] A newborn shows hours left; a missed calf is accounted for with its effect.
- [ ] Withdrawal blocks the correct outlets with a release day.
- [ ] Every outlet enforces the same gates and rejects caller prices.
- [ ] No raw tool name, JSON, herd id or lot id is a primary label.
- [ ] Method, sire, protocol, outlet and calves are pickers; litres bounded and defaulted.
- [ ] The desk and calving pen render at 360 px without overflow and pass axe clean.
- [ ] A test names the behaviour: a protocol shows its published AI date without next-Night resolution, and an active withdrawal refusal names the release day.

## Core dependencies (out of scope)

- Conception probability, dystocia risk, gestation/birth processing, colostrum window, mortality inputs, growth curves, sale gates and NAV are engine-owned.
- The `mortalityCheck` stub with no live caller (C-01) is an engine issue; the UI relies on the live dailyMortality/colostrum path.
- Extending the sale gate with certificate/deadstock/head-count/price checks is engine truth; the UI shows only published gates.
- Exposing richer reproduction readouts in the projection is a server/frontend change; the engine models already exist.
