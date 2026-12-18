# Culvert - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-02-culvert.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk already treats culverts as a first-class drainage asset: the filter includes `culvert` and the asset row renders condition, `failed` badge and due day (`src/_astro/src/components/game/water-desk.tsx:466-473`, `:1934-1975`), while the unified watch list renders service state, `affects`, paused work orders and an enabling repair action (`water-desk.tsx:2033-2120`, `src/_astro/src/game/water-plan.ts:1189-1265`). The field drainage table exposes outlet mode, retention and trafficability (`water-desk.tsx:1808-1902`) and a priced `Protect assets from a flood` chore exists (`src/_astro/src/game/action-catalog.ts:1560-1566`). What is absent: the 120-day clock in words, a `Serves: Lane north, Field 3` explanation with `Why?`, a flood-exposure chip with a published damage cap, inspect/repair work-order previews (cost, machine, crew, days, condition after), a capped-damage receipt, and any AI watchlist panel.

## What the prompt asks for

- Hidden asset understandable: water crossing, condition, 120-day inspection clock, clear service role.
- Two consequences in one card: lane access and drainage.
- Flood damage fair: capped, explained, preventable with a priced protection action.
- Repair through a construct work order; see water go down and lane reopen.
- NAV honesty: a failed culvert costs value once; repair restores it.
- Guided Farm: `Buildings & works` / `Drainage and crossings` group with `Culvert C-1`, lane chip, blocked banner and storm warning with `Protect assets`.
- Manual: `More tools -> Infrastructure` with picker, inspect/repair/construct/protect and service panel.
- AI cockpit: `Infrastructure watchlist` row per culvert with condition, due day, flood exposure and model calls.
- Inspection sheet: cost, hours, risk and what failure means for lane and field; storm card: event, window, exposed assets, price and cap.
- Failure copy: overdue, blocked lane, no cash, no machine, duplicate damage, pledged asset.
- Accessibility: condition/status as words+numbers+colour, game-day countdown, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Culvert row with condition/due/failed | partial | partial | no | `water-desk.tsx:1934-1975`; watch row `:2055-2081` |
| 120-day clock in words | no | no | no | only glossary `glossary.ts:504-508` |
| Lane + field service in one place | partial | partial | no | `affects` chips `water-desk.tsx:2083-2093`; drainage table `:1808-1902` |
| Blocked lane / field banner | partial | partial | no | `water-desk.tsx:1989-2032` |
| Storm warning with price + cap | no | partial | no | generic `protect-flood-assets` `action-catalog.ts:1560-1566` |
| Inspect sheet with risk | no | partial | no | no deal lines `action-summary.ts:466-483` |
| Repair work order with machine/crew | no | partial | no | `Repair <kind>` only `water-desk.tsx:2014-2022` |
| Flood exposure chip | no | no | no | no exposure field in `water-plan.ts:1189-1197` |
| Damage receipt with cap | no | partial | no | no structured storm receipt projected |
| NAV single-posted line | no | no | no | no culvert value projection |
| Records > Infrastructure | partial | partial | no | search list `water-desk.tsx:2125-2149` |
| AI infrastructure watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No culvert-specific card.** Assets are rendered as a generic `kind` badge and id with a condition gauge (`water-desk.tsx:1934-1975`); there is no "water crossing" explanation, no `Serves: Lane north, Field 3`, and no `Why?` note.
- **No 120-day clock.** Due day prints as a number and relative days (`water-desk.tsx:2074-2081`) but the inspection period is available only in the glossary (`glossary.ts:504-508`).
- **Storm card is incomplete.** `protect-flood-assets` receives `assetId` and `payForSandbags` (`action-catalog.ts:1560-1566`), but no surface lists exposed assets, the protection price or a damage cap before the event; the prompt's central fair-choice moment is missing.
- **No exposure field.** `AssetWatchRow` carries condition, service state, affects, enabling tool and paused work orders (`water-plan.ts:1189-1197`) but no flood exposure or cap.
- **Repair has no preview.** The only repair affordance is the engine-published enabling action (`water-desk.tsx:2106-2116`); `actionSummaryLines` has no infrastructure case (`action-summary.ts:466-483`).
- **Damage is not explained.** A storm receipt with condition lost, cap and NAV change is not projected; a failed culvert can only be seen as a generic `blocked` badge.
- **No AI view.** `AIScreen.tsx:432`, `:697` and `log-panel.tsx:239` give a log stream, not a watchlist.

## Proposed UX

- **Drainage and crossings group** in the Water desk (`office-dialog.tsx:288`): a `Culvert C-1` row with condition number + word + shape, `Due day 60 · in 12 days`, a `Flood exposure` chip, and `Serves: Lane north, Field 3` with a `Why?` expander built from `affects` (`water-desk.tsx:2083-2093`).
- **Inspect sheet** reuses the action dialog (`action-dialog.tsx:471-505`): cost, crew hours, risk band and a plain sentence "If this crossing fails, the lane and Field 3 lose drainage and access", with cash after and confirm.
- **Storm warning card**: event name, expected window in game days, exposed assets, `Protect assets - $X` price and the damage cap on the face; the confirm restates the covered assets. Reuse `protect-flood-assets` (`action-catalog.ts:1560-1566`).
- **Repair sheet**: machine and crew pickers with availability reasons, days, cost, condition after and the service restored (lane chip clears, field drainage improves).
- **Receipts**: flood damage with cap, inspection result, failure notice, repair complete and NAV delta; a protected storm reads `Protected - damage reduced` with covered assets, an unprotected one shows the single capped NAV line.
- **Blocked banner** keeps `role="alert"` (`water-desk.tsx:1991`) and names the lane and field with `Repair culvert C-1` / `Use another route` if one exists.
- **Guided / Manual / AI**: same actions in `More tools -> Infrastructure` for Manual; a level 0-1 `Infrastructure watchlist` row per culvert in the cockpit.

## Data and server needs

- Publish flood exposure and a published damage cap per asset; `AssetWatchRow` (`water-plan.ts:1189-1197`) currently has neither.
- Publish a priced storm-protection quote with the covered asset list before the event.
- Publish an inspection/repair quote (cost, hours, machine, crew, days, condition after, risk band) so the dialog can show a deal.
- Publish a structured storm receipt with condition lost, cap applied and NAV delta, tagged protected/unprotected.
- Publish lane and field service names (not just `affects` tokens) with a why-note.
- Redaction: asset ids in disclosures; visible copy uses "culvert", lane and field names, dollars and game days.

## Accessibility

- Condition and status are words + numbers + colour; `MetricGauge` (`game-ui.tsx:138-202`) carries the number and bar, add the word to the accessible name.
- Flood warning uses a game-day countdown, not a real-time flash; reuse `countdownLabel` (`finance-desk.tsx:232-236`).
- Service chips keep text and a list alternative; `Why?` is exposed text, not a hover-only title.
- Keyboard path card -> Inspect/Protect -> Review -> confirm; Escape with discard guard (`action-dialog.tsx:446-463`), focus returns to the card.
- Reduced motion: no water/shimmer animation is required; seed at `global.css:216`.
- At 360 px the culvert card and storm warning stack (`flex-wrap` rows at `water-desk.tsx:2053`); `Protect`, `Inspect`, `Repair` keep 44 px targets; axe clean with the storm card open.

## Player mental model and learnability

- **Prerequisites:** water crosses under roads; a lane carries machines to fields.
- **Likely misconception:** the culvert is invisible, so it is unimportant. One card must show both lane access and drainage; the service chips are its visible face.
- **First success:** inspect a culvert before its 120-day due day, then protect it before a storm.
- **Teaching order:** what a culvert does, condition and due day, inspect, lane and field effects, flood protection, repair.
- **Safe practice:** a first storm with a low-cost protection option makes the choice reversible; none exists today.

## Usability risks

- **Skipping the inspection** - prevention: due-day chip and storm-window warning on the card; recovery: `Culvert overdue` explains risk and offers `Inspect`.
- **Ignoring the flood warning** - prevention: exposed assets, price and cap before the event; recovery: unprotected damage is applied up to the cap and explained.
- **Blocked lane with no route** - prevention: failure banner names lane and field; recovery: `Repair` or `Use another route` if available.
- **Trust risk - a missing flood cap read as unlimited** - prevention: `Not published` for absent cap and no invented number; recovery: journal shows the single NAV change with its source line.
- **Disabled `Protect` with no visible reason** - prevention: when cash is short the button says `Not enough cash ($X short)`; recovery: offer protecting only the highest-exposure asset.
- **Duplicate storm damage** - prevention: a read-only damage receipt once applied; recovery: journal shows one NAV line.

## Emotional experience and pacing

- **Before:** low awareness of an unseen asset.
- **During:** discovery and a satisfying protect-before-storm choice; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** relief that the lane stayed open.
- **Peak and ending:** the storm passing with reduced damage is the peak; the repair receipt and NAV recovery are the ending. Remove the feeling of an arbitrary loss.

## Juice and feedback moments

- **Inspection** (level 2): condition ring updates and lane chip refreshes; reduced motion: instant; sound: none.
- **Storm protection** (level 1): protected asset chips lock in before the event; reduced motion: same; sound: none.
- **Storm receipt** (level 2): damage and cap appear in one card; reduced motion: static; sound: none.
- **Lane reopens** (level 3): blocked banner clears and queued work starts; reduced motion: final state; sound: none.

## Open questions

- Does an invisible asset feel worth caring for before a first failure?
- Is flood protection priced so a student can rationally say yes?
- Should the culvert card lead with the lane or with the drainage effect?

## Acceptance criteria

- [ ] A student can inspect, protect and repair a culvert without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Inspection, storm, failure and repair results appear in the journal/inbox and are inspectable.
- [ ] A student can explain what a culvert does and why the 120-day inspection matters.
- [ ] The card shows both lane and drainage effects in words.
- [ ] Flood protection is priced and shown before the storm with exposed assets and cap.
- [ ] Damage is capped, explained and NAV moves once.
- [ ] Repair reopens the lane and restores service.
- [ ] A failed asset never silently blocks work.
- [ ] Missing cap, price or condition reads `Not published`, never zero or unlimited.
- [ ] At 360 px the cards stack and axe is clean with the storm card open.
- [ ] A test would fail if protection were recorded without a capped, single NAV change.

## Core dependencies (out of scope)

- Lane-access and drainage service effects from a culvert are engine-owned (`water-plan.ts:1258-1265` reads published state).
- Flood targeting, damage caps, protection handling and NAV pricing are engine rules.
- The 120-day clock, inspection risk and seeded outcomes are engine-owned.
- Repair construct jobs and crew/machine binding live in engine work orders; the UI can only stage them.
- Flood exposure per asset must be published before the card can show it.
