# Honey bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/09-honey-bees.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the apiary is fully modelled and projected, and the Manual tools can run every action, but no Guided Farm surface reads the colonies: there is no apiary desk, colony card, mite card, contract card or honey sale gate beyond the neighbours channel.

## What the prompt asks for

- See the baseline: colony ids, population, health, mite level, syrup and winter feed, queen status, withdrawal, siting and forage, contracts, honey lots and the colony high-water mark.
- Name the trigger: a skipped feed, a late or skipped mite treatment, ignored queen failure, a hive moved near a spray, smoke or wet storage, or no winter ration.
- Feel the first effect: health, population, mite load, feed, queen status, taint, contract state and liability change visibly.
- Watch it compound: mite damage above the threshold, dearth and starvation, queenless decline, population loss and winter debt accrue under clear bounds.
- See it spread: nearby colonies, pollination crops, neighbour beekeepers, honey buyers, spray work orders and shared labour.
- Find it after the year boundary: mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing survive the rollover.
- Act on the first warning: an apiary card naming cause, severity, affected colony ids, deadline and enabling action before the colony is lost.
- Recover at a real cost: feed, treat, requeen, split, reposition, clean storage, harvest after withdrawal - charged once and bounded, residual damage kept.
- Face the buyer: tainted, grade C or processing honey and weak stocks are discounted or refused at every outlet.
- Reconcile pollination fees, honey sales, feed and treatment costs, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary header: colonies, avg health, honey stored, winter risk | no | no | no | `apiary` is projected into the observation `observe-views.ts:3722-3885` and bounded into `desks.apiary` `sessions/observation.ts:628,638`; no component renders it |
| Colony card: population, health, mite band, queen, feed, high-water id | no | partial | no | `desks.apiary` typed `unknown` `protocol.ts:936`; only `neighbours-desk.tsx:285-290` reads apiary scalars |
| Mite card: load vs threshold, season curve, treatment, withdrawal | no | partial | no | Varroa curve and thresholds `apiary-quality.ts:54-59,93`; `miteDynamics` projected `observe-views.ts:3826-3835`; treatment is a `manage_bees` action `apiary.ts:46` |
| Siting card: forage factor, drift exposure, bloom plan, constraints | no | partial | no | `driftGeometry`, `forageIndex`, `bloomCalendar` `observe-views.ts:3728-3820`; `HIVE_SITE_CONSTRAINTS` `apiary-quality.ts:655`; no UI |
| Pollination card: offers, accepted, delivered, booking-fee share | partial | partial | no | Apiary channel and contract list `neighbours-desk.tsx:630-665`; booking fee share `apiary-booking-fee.ts:4`; contract actions in `manage_bees` |
| Honey card: lots, grade, storage quality, taint, buyer standing | partial | partial | no | Honey price in the apiary channel `neighbours-desk.tsx:287`; storage lots and `lot-quality.ts:543`; no honey-specific card |
| Sale gate: grade, oversupply discount, refusal code, release path | no | partial | no | `honeyTradeBlocked` and `apiarySaleBlocked` enforce it `apiary.ts:19-33`; `HONEY_OVERSUPPLY_DISCOUNT_SHARE` `bees.ts:470`; no UI shows the gate |
| Warnings: mites, feed low, queenless, dearth, spray, smoke, winter | partial | partial | no | Generic alerts tab `journal-panel.tsx:120-128`; `apiaryAlerts` `bees.ts:854`; no apiary grouping or card |
| Recovery actions: feed, treat, requeen, split, move, contract, harvest | no | yes | no | All are `manage_bees` actions `apiary.ts:46`; none is in the guided catalog `action-catalog.ts:208-410` |
| Empty state naming a colony, syrup and a hive | no | no | no | Generic record search only `animals-desk.tsx:1059-1062` |
| Year-boundary persistence visible | no | no | no | No frontend reads winter loss, taint, grade or contract history |
| Reconcile the harvest and contract once | partial | partial | no | Shared settlement ticket `action-dialog.tsx:249-360`; no apiary reconciliation |

## Gaps

- The apiary has no home. `desks.apiary` is on the wire but the Office tab map has no apiary or bee desk (`office-dialog.tsx:191-215`); the Animals desk only matches apiary records through a generic regex (`animals-desk.tsx:45-48`).
- The data is there and unread: health, population, mite level, queen status, feed ETA, withdrawal, buyer standing, placement, drift geometry, smoke taint, stored grade, storage temperature and humidity, winter risk, split readiness, forage index and water stress are all projected (`observe-views.ts:3722-3885`).
- Mites are the signature failure and have no card. The season curve, the winter-risk threshold of 0.25 (`bees.ts:337`) and the withdrawal clock exist, but a student sees only a raw `miteLevel` number if they open the record.
- Contracts are shown only as a neighbour-side list. The booking-fee-only outcome (`POLLINATION_BOOKING_FEE_SHARE = 0.25`, `apiary-booking-fee.ts:4`) and the settlement-risk factors (`bees.ts:476-495`) are not explained where the player accepts an offer.
- Honey sale has a gate the UI does not name. Grade, oversupply discount, buyer standing and the hold are enforced in the tool (`apiary.ts:19-33`; `apiary-quality.ts:963`), so a refusal reads as a broken button.
- Winter preparation has no surface: syrup reserve, winter-feed deficit, spring survivors and winter risk are projected (`observe-views.ts:3794-3810`) but not shown.
- Split readiness and blockers (`apiary-gates.ts:22-44`) are projected and unread, so the split action has no readiness explanation.
- Spray danger is only a one-line note inside the pest triage wizard ("hives are on or near this farm", `pest-triage-wizard.tsx:190-200`); the apiary itself never shows drift exposure or a spray night.
- There is no guided feed, treat, requeen, split, move or harvest verb (`action-catalog.ts:208-410`), and the glossary has no Varroa, colony, super, dearth or taint term (`glossary.ts:18-430`).

## Proposed UX

- **Entry:** Animals desk -> species rail -> Apiary, or Office -> Animals -> Apiary. The farm map's `BEE` tile opens the same page. The page is one screen with a colony list and a selected-colony detail, not a wall of cards.
- **Apiary header:** colonies, average health, honey kilograms stored, winter-risk chip and a `Harvest` button that is enabled only when something is ready.
- **Colony list:** one card per colony (`B-<n>`), sorted by risk: health band, mite band against the threshold, queen status chip, feed days, and a high-water id when the colony was split from another. A dead colony is shown as a settled card, never silently removed.
- **Colony detail tabs:** Overview, Mites, Queen, Siting, Contracts, Honey, History. The tab set is the same pattern as the herd page (`animals-desk.tsx:645-674`), so it is learned once.
- **Mites card:** current load against the damage threshold and the varroa season curve as a small sparkline, with the withdrawal countdown beside it. `Treat mites` previews the product cost, the expected drop and the withdrawal days.
- **Queen card:** queen status, recovery window, and `Requeen` (disabled with the reason during the window) or `Split` with its blockers listed.
- **Siting card:** placement, forage index, drift exposure factor, nearest sensitive neighbour and the bloom calendar. `Move hives` shows the cost and the stress it causes, and warns on a daytime move.
- **Contracts card:** open offers with hives required, duration, pay and the booking-fee-only warning; accepted contracts show delivered colonies. `Accept` and `Cancel` are explicit.
- **Honey card:** lots with grade, moisture, taint risk, storage temperature/humidity, buyer standing and `Clean storage` / `Harvest honey`.
- **Sale gate:** the grade, the oversupply discount and any refusal code with a release path; a C-grade lot is labelled, not hidden.
- **Primary flow:** Apiary -> mite chip amber -> Mites tab -> Treat -> withdrawal chip on Honey -> wait -> Harvest -> grade B -> Sell -> ticket and journal line.

## Data and server needs

- Replace `apiary?: unknown` with a typed `ApiaryDeskView` in `protocol.ts:936`, mirroring the fields already produced by `projectApiaryBlocks` (`observe-views.ts:3722-3885`).
- Render the apiary slice in a dedicated desk component registered in `office-dialog.tsx:191-215`, with the colony list and the detail tabs.
- Surface the honey sale gate and buyer standing from `apiary-quality.ts:963` and the storage quality from `apiary-quality.ts:339`.
- Project the pollination contract terms, booking-fee share and settlement risk factors (`bees.ts:476-495`) beside the offer.
- Add guided catalog entries for feed, treat, requeen, split, move, harvest and contract accept, backed by the existing `manage_bees` actions (`apiary.ts:46`).
- Keep settled honey revenue and contract pay engine-owned; the UI reconciles the ticket and never mints a price.

## Accessibility

- Keyboard path: colony list -> colony card -> tablist (Arrow/Home/End) -> action -> Review -> Do it.
- Mite band, queen, taint, withdrawal, winter risk and drift are icon + text, never colour alone.
- Numbers in kilograms, pounds, percent, days and dollars, tabular and with units; estimates (forage, drift, grade before settlement) are labelled.
- Reduced motion: the colony population chart and hive-move transition settle instantly; no flashing on a swarm or spray event.
- Plain copy for Varroa, dearth, brood, super, taint and requeen, each with a first-use glossary entry.

## Player mental model and learnability

- **Prerequisites:** bees need forage, feed and mite control; a queen drives the colony; honey is graded.
- **Likely misconception:** "bees look after themselves." The colony card shows mite load, feed and queen status declining before collapse, so the slope is visible.
- **First success:** a first honey harvest at B grade or better.
- **Teaching order:** feed -> mites -> queen -> siting and forage -> pollination -> harvest and storage -> winter -> hive sale and disposal.
- **Safe practice:** Practice mode; a treatment is previewed with its withdrawal, and contract terms are shown before accepting.

## Usability risks

- **A mite count below the alert is trusted** - prevention: the mite card shows the season curve as well as the threshold, and the projected crossing day; recovery: treat early, accept the withdrawal.
- **A pollination contract is accepted without delivery** - prevention: the contract card shows the hives required and the booking-fee-only outcome; recovery: deliver or cancel with the penalty.
- **Smoke-tainted honey is sold as premium** - prevention: the storage card shows taint risk and grade before the sale; recovery: clean the storage and accept the downgrade.
- **Trust risk: the honey grade is an estimate until the buyer settles** - prevention: label it `Estimate` with the factors; recovery: the ticket shows the final grade and standing.

## Emotional experience and pacing

- **Before:** curiosity and calm - the hum of a healthy yard.
- **During:** the season's work, then a mite or spray card that raises the stakes while the screen stays quiet.
- **After:** sweetness at a good harvest, or the quiet loss of a colony.
- **Peak and ending:** the first supers coming off is the peak; the winter check is the ending. Remove idleness, keep patience.

## Juice and feedback moments

- **Honey harvest** (level 3): the supers come off and the honey weight settles exactly on the reported kilograms; reduced motion: static weight; sound: bees and a soft lid thud, opt-in.
- **Mite treatment** (level 1): the mite band drops and the withdrawal starts; reduced motion: static band; sound: none.
- **Requeen** (level 2): the queen marker returns and the population trend turns; reduced motion: static marker; sound: none.
- **Hive sale** (level 3): the colony and its history settle on one ticket; reduced motion: final ticket; sound: a quiet paper sound, opt-in.

## Open questions

- Should colonies be inspected individually or only as an apiary aggregate?
- How much of the spray and drift chain belongs to neighbours versus the player's own crops?
- Should winter loss be shown as a forecast in autumn or discovered in spring?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Mite load above the threshold drains health, and the treatment withdrawal is shown on the honey card and the sale gate.
- [ ] A queenless colony declines, and the requeen action is discoverable with its recovery window.
- [ ] Dearth and the winter ration are visible before starvation.
- [ ] A spray event near the apiary raises drift exposure and taints honey.
- [ ] Grade C, tainted or oversupplied honey is discounted at every buyer, with the refusal code named.
- [ ] A pollination contract with no delivered colonies settles at the booking fee, not the full fee.
- [ ] A sold hive settles once and a dead colony id is never reused.

## Core dependencies (out of scope)

- Mite growth, colony population and winter survival are engine calibration; the UI displays them.
- Honey grade, buyer standing, contract terms and hive value are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The apiary has no home. `desks.apiary` is on the wire but the Office tab map has no apiary or bee desk (`office-dialog.tsx:191-215`); the Animals desk only matches apiary records through a generic regex (`animals-desk.tsx:45-48`).
  - The data is there and unread: health, population, mite level, queen status, feed ETA, withdrawal, buyer standing, placement, drift geometry, smoke taint, stored grade, storage temperature and humidity, winter risk, split readiness, forage index and water stress are all projected (`observe-views.ts:3722-3885`).
  - Mites are the signature failure and have no card. The season curve, the winter-risk threshold of 0.25 (`bees.ts:337`) and the withdrawal clock exist, but a student sees only a raw `miteLevel` number if they open the record.
  - Contracts are shown only as a neighbour-side list. The booking-fee-only outcome (`POLLINATION_BOOKING_FEE_SHARE = 0.25`, `apiary-booking-fee.ts:4`) and the settlement-risk factors (`bees.ts:476-495`) are not explained where the player accepts an offer.
  - Honey sale has a gate the UI does not name. Grade, oversupply discount, buyer standing and the hold are enforced in the tool (`apiary.ts:19-33`; `apiary-quality.ts:963`), so a refusal reads as a broken button.
  - Winter preparation has no surface: syrup reserve, winter-feed deficit, spring survivors and winter risk are projected (`observe-views.ts:3794-3810`) but not shown.
  - Split readiness and blockers (`apiary-gates.ts:22-44`) are projected and unread, so the split action has no readiness explanation.
  - Spray danger is only a one-line note inside the pest triage wizard ("hives are on or near this farm", `pest-triage-wizard.tsx:190-200`); the apiary itself never shows drift exposure or a spray night.
  - There is no guided feed, treat, requeen, split, move or harvest verb (`action-catalog.ts:208-410`), and the glossary has no Varroa, colony, super, dearth or taint term (`glossary.ts:18-430`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
