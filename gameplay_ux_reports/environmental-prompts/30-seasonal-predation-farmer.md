# Seasonal predation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/30-seasonal-predation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Animals desk has a dedicated "Protection" section that prints a predation risk band, a percent-avoided protection figure, days to peak and recovery steps, and there is a plain-language `PREDATION_EVENT` journal explanation (`src/_astro/src/components/game/animals-desk.tsx:1432-1476`; `src/_astro/src/game/language.ts:864-865`). There is also an `install_wildlife_control` verb for fencing/netting (`src/_astro/src/game/action-catalog.ts:1090-1096`). What is missing is the seasonal calendar, the named introduction event with its multiplier, a night-shelter/hygiene work-order UI with cost and duration, a per-night loss line naming the cause, and a year recap against the bands. The player can see a current risk word, but cannot read the pattern or attribute a loss.

## What the prompt asks for

- Predation card with season/day, named predator band, herd exposure in words, housing and hygiene status.
- Risk explained as seeded seasonal bands and predator profiles, with animals most exposed.
- Introduction events (fox raid, wildlife) shown with multiplier, date and affected herds.
- Night shelter, barn cleaning and fence reinforcement as real work orders with cost, duration and exposure change previewed.
- Event answers as a choice list (guard/move/accept) showing exposure after each choice.
- Nightly losses named by cause and driving event, with a receipt for shelter, fence and loss.
- Calendar strip of band changes and the next high-risk window.
- Season recap comparing losses against calendar bands, guarded vs unguarded nights.
- Crew coverage per night and a full-barn state with free spaces and occupants.
- Accessible 360 px layout, 44 px targets, named bands and axe-clean shelter dialog.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Predation risk band on herd | partial | partial | no | Protection section prints "Predation risk" band and "Protection % avoided" (`src/_astro/src/components/game/animals-desk.tsx:1432-1476`) |
| Season/day and next risky window | no | no | no | "Days to peak" is published, but no calendar strip or season label (`animals-desk.tsx:1453-1455`) |
| Named levels + exposed animals | partial | partial | no | Band is a raw string; "Risk  ⚠ high" tone only (`animals-desk.tsx:1439-1445`; `src/_astro/src/game/herd-plan.ts:1894`) |
| Introduction event with multiplier | no | partial | no | No event card; journal has a generic `PREDATION_EVENT` explanation (`src/_astro/src/game/language.ts:864-865`) |
| Night shelter with cost + nights | no | partial | no | Housing section lists housing only; no nightly shelter verb (`animals-desk.tsx:2052`) |
| Barn hygiene band + cleaning action | partial | partial | no | Care-due card shows bedding age and housing headroom, no hygiene band (`animals-desk.tsx:2263-2272`) |
| Fence / wildlife control | partial | partial | no | Catalog offers `install_wildlife_control` below-threshold refusal (`src/_astro/src/game/action-catalog.ts:1090-1096`) |
| Choice-list event answer | no | no | no | No event-choice UI; only generic action buttons (`animals-desk.tsx:2317-2337`) |
| Nightly loss named by cause | no | partial | no | Generic journal explanation, no per-night cause line (`language.ts:864-865`) |
| Full barn reason + occupants | partial | partial | no | Housing-full plain copy exists; no free-space/occupant list in the desk (`language.ts:643`) |
| Crew coverage per night | partial | partial | partial | Herd-work card lists sessions/day/cost, not nightly predator coverage (`animals-desk.tsx:101-189`) |
| Receipts (shelter, fence, loss) | no | no | no | No such receipt stage; generic toasts only (`animals-desk.tsx:2317-2337`) |
| Season recap vs calendar bands | no | no | no | Recap has no predation block (`src/_astro/src/game/season-recap.ts:965-999`) |
| Guardian-animal handling | yes | partial | no | Dog is never offered for sale, with an explicit note (`animals-desk.tsx:1470-1473`) |

## Gaps

- **No calendar strip.** Only "Days to peak" is projected (`animals-desk.tsx:1453-1455`); the seeded band changes cannot be seen.
- **No named band levels.** The band is a raw string with a high-risk tone, not "low / rising / high" with a one-line meaning (`animals-desk.tsx:1439-1445`).
- **No introduction event card.** The journal explains a `PREDATION_EVENT` but does not name a multiplier or affected herds (`language.ts:864-865`).
- **No shelter or hygiene work-order UI.** The Protection section is read-only; actions come from a generic toolbar that lists available verbs with `title` reasons (`animals-desk.tsx:2479-2490`).
- **Losses are unattributed on screen.** No nightly line ties a loss to a cause and event (`animals-desk.tsx:1831-1851`).
- **Full barn has no occupant detail.** Housing-full copy exists in `language.ts:643`, but the desk shows only headroom (`animals-desk.tsx:2268-2272`).
- **AI trace has no predation domain.** Bees/pasture/protection tools fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).
- **Recap lacks the pattern.** Enterprise animals row counts head and product units only (`src/_astro/src/game/season-recap.ts:965-999`).

## Proposed UX

- **Predation card** on the Animals desk: season and day, a named band gauge ("rising", "high") with a text value and one-line meaning, herd exposure in words, shelter/hygiene status and the next window from a calendar strip. Reuse `MetricGauge` and `DateWindow` (`src/_astro/src/components/common/game-ui.tsx`).
- **Introduction event card** in the inbox: what arrived, when, the multiplier and affected herds, with a plain "it changes the band to X" line and a **Guard / Move / Accept** choice list showing exposure after each choice before confirm.
- **Housing panel** with barns, capacity, occupants, shelter quality and hygiene band; a full barn is disabled with "full — 0 of 12 spaces" and an offer to move a herd.
- **Work-order dialogs** for Night shelter (herd, barn, nights, nightly cost, exposure before → after, crew coverage per night), Clean (barn, crew, hygiene band change) and Fence (paddock, fence type, build days, risk remaining until completion). Reuse the **action dialog** with preview and receipt stages.
- **Nightly loss list** in the journal: each morning, cause + event + herd + settled loss, with a link to the previous night's shelter state.
- **Calendar strip** marking band changes and the next high-risk window, with a table alternative for screen readers.
- **Primary flow.** Notice band rising → open housing → preview shelter → confirm → read morning loss list → plan from calendar.
- **Empty state.** "Quiet season so far. The predation card rises as the band changes."

## Data and server needs

- Typed desk projection for predation: band name and source, season/day, exposure words, housing/hygiene band, capacity and occupants, next risky window.
- Introduction events with kind, day, multiplier and affected herd ids (names only on the surface).
- Work-order previews with nightly cost, duration, exposure before/after and crew coverage per night.
- Nightly loss rows with cause, driving event and herd.
- Redaction: neighbour/landlord ids and raw event codes stay behind the desk; use named causes and plain reasons.

## Accessibility

- Keyboard path: predation card → housing panel → shelter dialog → confirm, focus returns to gauge; tab navigation already supports arrows/Home/End (`animals-desk.tsx:1961-1979`).
- Named levels and icons, never amber/red alone; gauge accessible name includes its level word.
- Animals, cost and loss counts with tabular figures; forecasts labeled.
- Reduced motion: gauge snaps to level; moving shadows/eyes decorative and off.
- 360 px: card, housing panel and dialog stack with no horizontal overflow; Shelter/Clean/Fence ≥44 px; axe-clean with dialog open.

## Player mental model and learnability

- **Prerequisites:** predators are more active in some seasons; shelter protects animals; disease spreads in dirty housing.
- **Likely misconception:** risk is random. The calendar and event cards correct this by showing seeded bands and introductions.
- **First success:** sheltering before a high-band night and seeing zero losses in the morning.
- **Teaching order:** band → exposure → shelter → hygiene → introductions → losses.
- **Safe practice:** Practice mode with a small herd; shelter is a nightly choice, fencing previewed.

## Usability risks

- **Two risk figures disagree** - prevention: one published figure per screen with a source label; recovery: detail explains the difference.
- **Loss is unattributed** - prevention: every morning loss names cause and event; recovery: history links to the night record.
- **Shelter assumed permanent** - prevention: nightly duration and cost in confirm; recovery: card lists covered nights.
- **Band read as certain** - prevention: label it a seasonal likelihood; recovery: calendar shows pattern and outcomes so far.
- **Full barn disabled with no reason** - prevention: "full — 0 of 12 spaces" with occupants; recovery: dialog offers a move.
- **Crew gap not shown** - prevention: coverage per night before booking; recovery: uncovered nights offer penning work or reschedule.

## Emotional experience and pacing

- **Before:** watchful — the season is turning.
- **During:** protective tension on high-band nights, then a morning check.
- **After:** relief when safe, sober attribution when not.
- **Peak and ending:** first high-band night held without loss; the ending is the year recap. Remove jump-scare: risk is forecast, not ambush.

## Juice and feedback moments

- **Band rises** (level 1): gauge steps to the named level; reduced motion: level changes in place; sound: none.
- **Shelter holds** (level 2): morning card reads "no losses"; reduced motion: static card; sound: morning bird, opt-in.
- **Introduction event** (level 2): card slides in with cause and herds, once; reduced motion: static card; sound: low note, opt-in.
- **Year recap** (level 3, milestone): losses by cause count against bands; reduced motion: static recap; sound: grounded tone, opt-in.

## Open questions

- Single band gauge or per-species bands?
- How much to explain the next morning versus at the recap?
- Is fencing taught as a long-term investment or a nightly stopgap?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Card shows season, band, exposure and shelter status together.
- [ ] Introduction event names multiplier and affected herds.
- [ ] Every morning loss names cause and event.
- [ ] Herd, barn, paddock and fence type are pickers; nights/cost bounded and previewed.
- [ ] Full barn disabled with reason and occupants listed.
- [ ] 360 px, no horizontal overflow, 44 px targets, axe-clean with dialog open.

## Core dependencies (out of scope)

- Predation risk, profiles, introduction multiplier, hygiene and nightly loss settlement are engine-owned.
- The nightly herd pass owns losses and injuries; the UI attributes and reports.
- Seeded seasonal bands come from the engine calendar; the UI shows them as likelihoods.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
