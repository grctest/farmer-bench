# Pivot without breaking the farm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - purchases already run through a preview-and-confirm action dialog and the engine has versioned whole-farm plans with an amend/supersedes link, but no dashboard surface reads the published plan, there is no Enterprises strip, no pivot recap and no plan-update flow, so the player cannot see that a pivot left the plan stale.

## What the prompt asks for

- **Pivot through real purchases:** livestock, bees, machinery and land activate only through concrete shop actions with real effects.
- **Plan stays valid:** the recorded plan is never silently discarded; it is still valid or explicitly re-baselined by the player.
- **Domains grow:** new enterprises appear on the Farm board and in the plan's coverage.
- **Same season shape:** day count, four phases and ruleset unchanged by the pivot.
- **State stays sound:** no half-filled enterprise state is presented as working.
- **Comparable runs:** a pivot season and a no-pivot season can be compared under the same seed.
- A **Farm plan panel** with recorded plan, coverage and superseded versions.
- An **Enterprises strip**, shop purchase dialogs and a **pivot journal recap**.
- Manual forms for livestock, apiary establishment, machinery and land plus plan record/replace.
- AI cockpit entries with the domain delta and the plan's before/after state.
- A **plan version compare**, an **empty state**, and an **Update plan chip that never disappears until handled**.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pivot through real purchases | partial | partial | no | The Shop has livestock and machinery tabs only (`shop-dialog.tsx:8-16`, `:114-133`); `buy_livestock` and `buy_machine` are catalog chores (`action-catalog.ts:212`, `:415`); land is a tool-index action (`land-desk.tsx:648-674`) and apiary tools are absent from the catalog |
| Plan stays valid / re-baselined | no | partial | no | The engine files plans with `revision` and `supersedes` (`farm-plan.ts:19-34`) and `recordFarmPlan(..., amend:true)` re-baselines (`:94-160`); `record_farm_plan` is a tool (`tools/registry/farm-plan.ts:22-60`) but no chart surface shows or updates a plan |
| Domains appear on the board | no | no | no | `farm-board.tsx:120-321` renders fields, herds and buildings only; the engine's `activeDomains` (`active-domains.ts:12-37`) is published in the observation (`observe.ts:3668`) but nothing in `src/_astro` consumes it |
| Plan coverage of enterprises | no | no | no | `protocol.ts:953` publishes `farmPlan?: unknown` and `observation.ts:634` forwards it; a repository search finds no component that reads `farmPlan` |
| Same season shape stated | partial | partial | no | The four-season ribbon exists (`season-journey.tsx:1-40`) and the recap prints "days played of horizon" (`season-recap.ts:111-114`), but nothing ties a pivot to "same 365 days, same four phases" |
| Incomplete enterprise state surfaced | partial | partial | no | `domainCapabilityMap` reports enabled-but-absent state (`active-domains.ts:50-105`) and an alert is raised (`observe-alerts.ts:1723-1734`); it reaches the player only as a one-line journal alert (`journal-panel.tsx:346-361`) |
| Plan version list and compare | no | no | no | `latestFarmPlan` filters superseded versions (`farm-plan.ts:204-225`) and `MAX_FARM_PLANS` bounds retention (`:41`), but no compare view exists |
| Update plan chip | no | no | no | No plan UI exists to carry it |
| Pivot recap | no | no | no | The day recap lists delta lines only (`day-recap-dialog.tsx:17-45`) |
| Comparable runs | no | partial | no | The seed is shown in Manual only when the preference is on (`PlayScreen.tsx:457-459`); Compare lives on the evidence side of the dashboard |
| Purchase preview with plan impact | partial | partial | no | The action dialog enforces Details then Review before "Do it" (`action-dialog.tsx:133-151`), but the preview names no domain delta or plan impact |

## Gaps

- The engine plan and its versions are invisible: the protocol publishes the slice (`protocol.ts:953`) and no UI reads it, so a recorded plan cannot guide, warn or be amended from the dashboard.
- There is no Enterprises strip and no enterprise card anywhere; the Farm board's building tiles (`farm-board.tsx:280-320`) are structures, not active domains.
- The Shop offers livestock and machinery but not bees or land (`shop-dialog.tsx:8-16`), so the four-way pivot is split across three entry points with different affordances.
- A purchase never says which domain it activates or that the plan will need updating; the action preview is schema-shaped, not farm-shaped (`action-dialog.tsx:190-226`).
- The published `domains` and `capabilities` are dropped by the projection, so a half-configured enterprise is only a generic alert sentence.
- No stale-plan state exists, so nothing can show the old plan greyed with "recorded before your pivot".
- The "plan" the player meets in Guided Farm is the staged batch tray (`plan-tray.tsx:39-113`; `plan.ts:3-16`), which is a one-shot chore list, not the season plan - the two names collide with no explanation.
- There is no pivot recap, no domain-added count, and no statement that the season length and phases did not change.
- The season summary shows no seed in Guided Farm, so a pivot/no-pivot comparison under the same seed is not discoverable in play.

## Proposed UX

- **Enterprises strip (Farm board, one line under the map):** chips for each active domain - `🌱 Crops`, `🐄 Livestock`, `🐝 Bees`, `🚜 Machinery`, `🏗 Storage`, `💧 Water` - each with a state word (`active`, `needs setup`) and a `+ Add enterprise` chip that opens the Shop or Land desk. A plan chip sits at the end: `Plan · 2 missing`.
- **Farm plan panel (Office > Plan desk, and a summary card on the board):** current plan header with "Recorded day 96 · revision 2", planned revenue/expense/capital and planned acreage (from `farmPlanBudget`, `farm-plan.ts:82-92`), coverage chips per active domain (`Covered`, `Missing`, `Stale`), a version list, and an `Update plan` button. When the plan predates a pivot the panel is greyed with "Recorded before your pivot on day 128 - missing Livestock, Machinery".
- **Purchase dialog plan-impact block:** under the cost preview, three lines: "Activates: Livestock", "Adds chores: feed, vet check, milking", "Plan impact: this enterprise is not in your plan - you will be asked to update it". The block is text, not a modal.
- **Pivot recap (journal, one card):** "You added Livestock and Machinery on day 128 for $18,400. The season still runs 365 days in the same four phases." with a link to the plan panel.
- **Update plan wizard:** starts from the active domains with acreage prefilled, asks for intentions and budget assumptions, previews the new budget and coverage, then saves with `amend: true` so the old plan stays as a dated version. The plan panel's version list links to a side-by-side compare with text labels and outlines.
- **Incomplete enterprise checklist:** when a pen has no animals or a hive site has no hives, the enterprise chip reads `needs setup` and the drawer lists exactly what is missing with an enabling action; the plan update is blocked with the same checklist.
- **Primary flow:** notice the strip and plan summary -> buy from the Shop -> see the domain chip activate and the Update plan chip appear -> open the plan panel -> amend with the prefilled enterprises -> compare the old and new versions.
- **Hierarchy:** the strip is the always-visible layer; the plan summary is one card; the plan desk with versions and compare is one layer down; raw plan fields stay in the record details.

## Data and server needs

- Type the `farmPlan` desk slice in `protocol.ts` (currently `unknown`, `:953`): plan id, year, revision, supersedes, filed day, note, acreage by enterprise, and the variance rows the engine already computes (`farm-plan.ts:160-200`).
- Expose `domains` and `capabilities` from the observation (`observe.ts:3668-3669`) on `TurnContext`, so the strip and setup checklist read engine facts rather than inferring from records.
- Add `record_farm_plan`, `get_farm_plan_status` and `get_farm_plan_variance` (`tools/registry/farm-plan.ts:22`, `:103`, `:64`) to the Guided action catalog with the plan wizard.
- Give the purchase preview a domain-delta field; if the engine cannot publish the delta before the purchase, the UI may name the domain from a static enterprise table and must label it as expected, not settled.
- Surface the existing season shape from the session (`horizonDays`, phase enum) in the plan panel and pivot recap.
- For comparability, link the season summary to the seed the session already carries behind `seedVisible` (`protocol.ts:585-586`); keep `redactSeeds` unchanged.

## Accessibility

- Coverage chips use icon + name + state word (`Covered`, `Missing`, `Stale`), never colour alone.
- Version compare uses text labels plus outline differences; money and acreage carry units and `tabular-nums`.
- Keyboard: the version list is a table with row actions; the Update plan flow is a form with the preview before save and focus returned to the plan chip on close.
- Reduced motion: the pivot recap appears instantly and new chips get a short outline rather than a slide.
- Plain copy: "re-baseline" is shown as "update your plan"; "supersedes" as "replaces the day 96 version".

## Player mental model and learnability

- **Prerequisites:** the player knows a plan is a list of intentions and that enterprises can be added mid-season.
- **Likely misconception:** buying an enterprise automatically updates the plan. The persistent Update plan chip and the greyed stale plan must prove otherwise.
- **First success:** one pivot purchase that activates a domain and is followed by a plan update that takes effect the same day.
- **Teaching order:** plan -> purchase -> domain chip -> plan stale -> update -> compare versions.
- **Safe practice:** Practice mode starts with a cheap machine; the irreversible land purchase comes last with a second confirmation.

## Usability risks

- **The plan silently disappears** - prevention: versions are never deleted and the old plan stays listed; recovery: restore or inspect a previous version.
- **A purchase looks active but its enterprise is not** - prevention: the setup checklist appears in the purchase dialog before it settles; recovery: the enterprise chip names the missing piece.
- **The pivot is assumed to change the season structure** - prevention: the recap repeats "same 365 days, same four phases"; recovery: a Season card link.
- **Trust risk: the plan's enterprise count disagrees with the strip** - prevention: both read the same engine domain set; recovery: a refresh action and a "why is this different" note.

## Emotional experience and pacing

- **Before:** ambition mixed with the fear of breaking something.
- **During:** decisive purchases with clear consequences and a visible growing farm.
- **After:** pride in a bigger, still-coherent farm and a plan that still means something.
- **Peak and ending:** the peak is the revised plan superseding the old one while the strip shows every enterprise covered; the ending is the version compare that shows how far the farm came. Remove the fear that the pivot quietly invalidated something.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills and the plan coverage chip flips to Missing; reduced motion: instant flip; sound: a soft latch, opt-in.
- **Plan superseded** (level 3): the new version slides in while the old one is stamped "day 128 version" with a compare link; reduced motion: static stamp; sound: a quiet stamp, opt-in.
- **Pivot recap** (level 2): the recap card counts the domains added and repeats the unchanged-season line; reduced motion: static card; sound: none.

## Open questions

- Should the game ever block a purchase until the plan is updated, or is a persistent reminder enough?
- How many plan versions should be kept before archiving?
- Is land best taught as a plan-coverage change or as a separate expansion lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each pivot purchase (livestock, bees, machinery, land) activates its enterprise only through a real shop action and appears on the Farm board.
- [ ] A recorded plan is never silently invalidated; after a pivot the player sees a stale warning and an explicit update action.
- [ ] A revised same-year plan supersedes the old one as the baseline while the old version stays inspectable.
- [ ] The pivot recap states that the season length and phase structure are unchanged.
- [ ] Incomplete enterprise setup is surfaced as a plain checklist, never as a working enterprise card.

## Core dependencies (out of scope)

- Domain activation from state presence and the fixed tick-system list are engine-owned (`active-domains.ts`); the UI displays them.
- Plan persistence, versioning and supersession rules are engine-owned (`farm-plan.ts`); the UI mirrors them and never edits history.
- Purchase routing, delivery and setup requirements are engine state; the UI does not assume a purchase is instantly productive.
- A pre-purchase domain-delta projection is not currently published; until it is, the UI can only show an expected label.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The engine plan and its versions are invisible: the protocol publishes the slice (`protocol.ts:953`) and no UI reads it, so a recorded plan cannot guide, warn or be amended from the dashboard.
  - There is no Enterprises strip and no enterprise card anywhere; the Farm board's building tiles (`farm-board.tsx:280-320`) are structures, not active domains.
  - The Shop offers livestock and machinery but not bees or land (`shop-dialog.tsx:8-16`), so the four-way pivot is split across three entry points with different affordances.
  - A purchase never says which domain it activates or that the plan will need updating; the action preview is schema-shaped, not farm-shaped (`action-dialog.tsx:190-226`).
  - The published `domains` and `capabilities` are dropped by the projection, so a half-configured enterprise is only a generic alert sentence.
  - No stale-plan state exists, so nothing can show the old plan greyed with "recorded before your pivot".
  - The "plan" the player meets in Guided Farm is the staged batch tray (`plan-tray.tsx:39-113`; `plan.ts:3-16`), which is a one-shot chore list, not the season plan - the two names collide with no explanation.
  - There is no pivot recap, no domain-added count, and no statement that the season length and phases did not change.
  - The season summary shows no seed in Guided Farm, so a pivot/no-pivot comparison under the same seed is not discoverable in play.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
