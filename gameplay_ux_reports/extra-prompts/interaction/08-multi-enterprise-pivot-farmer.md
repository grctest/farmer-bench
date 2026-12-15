# Pivot without breaking the farm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Farm plan panel now exists in the Finance desk with an empty state, a version chip, intent rows, an acreage table and record/variance buttons, but the pivot itself is not surfaced: there is no stale-coverage warning or Update plan chip, no pivot recap, no version list or compare/restore, and the variance answer is only the generic receipt; the update form edits three money intents, not an enterprise checklist.

## What the prompt asks for

- **Pivot through real purchases:** livestock, bees, machinery and land activate only through concrete shop actions, each with a real effect.
- **Plan stays valid:** the recorded whole-farm plan is never silently discarded; it is still valid or explicitly re-baselined by the player.
- **Domains grow:** new enterprises appear on the Farm board and in the plan's coverage.
- **Same season shape:** the day count, the four phases and the ruleset are unchanged by the pivot.
- **State stays sound:** no half-filled enterprise (a pen without animals, a hive site without hives) is presented as working.
- **Comparable runs:** a pivot season can be compared with a no-pivot season under the same seed.
- **Farm plan panel:** current plan summary, coverage chips, "recorded on day N", a version list and a coverage warning.
- **Pivot recap:** a journal card naming the added domains, the cost and "the season still runs 365 days".
- **Purchase dialog:** price, financing, domain activated, chores added and plan impact, ending in an in-dialog receipt.
- **Plan version compare:** old versus new side by side, differences highlighted, with restore.
- **Plan update form:** a checklist of enterprises plus intention tags, defaulting to the current plan with the new enterprise pre-checked.
- **Never hide:** machinery slots start on delivery, and land changes the acreage every plan number is based on.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Farm plan summary panel | yes | yes | partial | `FinanceDesk` > `FarmPlanCard` (`finance-desk.tsx:700-827`, rendered at `1230-1234`); `farmPlanSummary` (`farm-plan-panel.ts:47-82`) |
| Empty state for no plan | yes | yes | no | "No plan recorded for this year..." (`finance-desk.tsx:717-721`); no cockpit surface |
| Version chip / supersedes label | yes | yes | partial | Badge and revision text (`finance-desk.tsx:730-734`; `farm-plan-panel.ts:60-68`); `FarmPlanDeskView` carries `revision`/`supersedes` (`protocol.ts:1661-1664`) |
| Version list, compare, restore | no | no | no | Only the current plan is projected (`observation.ts:3055`); no list or compare component |
| Coverage chips and stale warning | no | no | no | Panel never reads active domains; coverage lives unlinked in the Integrity desk (`integrity-desk.tsx:332-417`) |
| Update plan chip after a pivot | no | no | partial | No chip exists; the agent can call `record_farm_plan` with `amend` (`registry/farm-plan.ts:22-60`) |
| Enterprise checklist in the plan form | no | partial | no | Curated fields are three cents inputs, `amend` and `note` (`action-fields.ts:475-483, 1054-1085`); engine accepts `acreageByEnterprise` (`registry/farm-plan.ts:30-37`) |
| Variance readout (actuals vs plan) | partial | partial | partial | Panel prints "not published in this desk slice" and a button (`finance-desk.tsx:804-825`; `farm-plan-panel.ts:27-33, 79-80`); receipt renders no variance table (`action-dialog.tsx:902-910`) |
| Pivot recap journal card | no | no | no | Journal groups by day and phase only (`journal-panel.tsx:187`) |
| Season shape stated as unchanged | partial | partial | no | Day clock shows phase/day/horizon (`day-clock.tsx:25-44`); season ribbon shows position (`season-journey.tsx:17, 35-36`); no recap says it stayed the same |
| Purchase preview with plan impact | partial | partial | partial | Machinery compare shows cash after (`shop-dialog.tsx:324-395`); processing shows cash after (`490-494`); no plan consequence anywhere |
| In-dialog receipt with plan status | no | no | no | Generic receipt shows only top-level cents keys (`action-dialog.tsx:905-935`); no plan status |
| Incomplete enterprise surfaced | partial | partial | no | Species housing string in the shop (`shop-dialog.tsx:179-187`); no blocking checklist |
| Bounded pickers from served lists | partial | partial | partial | Species list (`shop-dialog.tsx:166-217`), dealer list (`245-317`); variance `planId` allows custom text (`action-fields.ts:1087-1092`) |
| Compare a pivot season with a no-pivot season | partial | partial | no | Compare screen flags different seeds but compares run series (`CompareScreen.tsx:130`), not enterprise mix |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" means what the agent can call or read through tools and `TurnContext`.

## Gaps

- The panel shows only the latest plan: `FarmPlanDeskView` is a single plan (`protocol.ts:1652-1669`) built from one record (`observation.ts:3055`), so there is no version list even though the engine keeps every revision (`registry/farm-plan.ts:100-120`).
- There is no stale state. `farmPlanAlerts` only reports unfiled and amended plans (`engine/farm-plan.ts:227-252`), and the panel does not consume alerts at all (`finance-desk.tsx:716-827`).
- Coverage is not joined to the plan. Active domains are published (`protocol.ts:4191-4192`) and shown as a collapsed badge list on the Farm desk (`farm-desk.tsx:608-629`), while per-enterprise capability sits in the Integrity desk (`integrity-desk.tsx:332-417`); neither compares against `acreageByEnterprise`.
- The variance figures are not in the desk slice, so `farmPlanSummary` hard-codes `variancePublished: false` (`farm-plan-panel.ts:27-33, 79-80`). The engine already computes actual, variance, obligations and equity (`engine/farm-plan.ts:160-169`).
- Even the variance action's answer is not laid out: the tool returns `plan`, `budget` and `variance` objects (`registry/farm-plan.ts:87-96`), but the receipt only lists top-level cents keys (`action-dialog.tsx:905-910`) and generic key/value rows (`outcome-banner.tsx:596-606`).
- The update form cannot express a pivot: `acreageByEnterprise` is accepted by the engine (`registry/farm-plan.ts:30-37`) but is not in the curated fields (`action-fields.ts:475-483`), so there is no enterprise checklist, no pre-checked new enterprise and no version preview.
- `get_farm_plan_status`, the natural source for a version list, has no action-catalog entry; only record and variance are listed (`action-catalog.ts:1409-1425`).
- The panel lives in Office > Money (`office-dialog.tsx:264`), not on the Farm desk or a Guided Farm surface, so a player looking at the Farm board may not find it.
- The empty state still renders the variance button with an empty plan id (`finance-desk.tsx:810-824`), and a blank id silently means "latest plan of the current year" (`action-fields.ts:1087-1092`).
- No purchase dialog warns about plan impact: the Shop has no plan copy (`shop-dialog.tsx:42-584`), and land is bought from the Office land desk, not the Shop (`action-catalog.ts:1243-1249`; `office-dialog.tsx:256`).
- No pivot recap exists; the journal has no plan or pivot line (`journal-panel.tsx:187`).
- "Plan" is still overloaded: the chore plan tray (`plan-tray.tsx:25, 40-41`) and the whole-farm plan share the word with no disambiguation.

## Proposed UX

- **Extend the Farm plan panel** rather than add a new one: keep the id/year/filed-day/version chips, add coverage chips per enterprise (Covered / Missing / Stale) and a stale banner above the intent rows.
- **Stale state:** "Recorded before your pivot on day 128 - missing Livestock, Machinery" with the old plan greyed, the missing enterprise list and an Update plan button that persists until handled.
- **Version list:** a compact table under the acreage table with day, revision, enterprise count, revenue/expense/capital totals, status (current/superseded) and Compare / Restore actions; Restore records a new revision instead of editing history.
- **Version compare:** old above new, stacked at 360 px, differences marked with text labels plus an outline, not colour alone.
- **Update plan form:** seeded from the current plan with each enterprise's acreage prefilled and the new enterprise pre-checked; intention fields and note; a preview of the new totals and the version that will be created; `amend` set automatically.
- **Variance table:** planned, actual and variance for revenue, expense and margin, plus upcoming obligations and equity, stamped "as of day N"; keep the honest "not published" note when the slice is absent.
- **Purchase warning:** in the shop review block, "This enterprise is not in your plan - you'll be asked to update it", and for land the changed acreage.
- **Pivot recap:** a journal card "You added Livestock and Machinery on day 128. The season still runs 365 days in the same four phases." with the cost total and a link to the plan.

Primary flow:

1. The player opens Office > Money and reads the plan: filed day, version, intents, acreage and coverage chips.
2. They buy a herd or machine; the purchase review names the enterprise and the plan consequence.
3. The plan panel flips the new enterprise to Missing and shows the stale banner with Update plan.
4. Update plan opens the seeded checklist; the preview shows old versus new totals and the revision to be filed.
5. Saving ends on a receipt naming the new revision and day, with Compare and Done.
6. The journal carries the pivot recap, and the version list keeps the old plan inspectable and restorable.

## Data and server needs

- A versions slice for the desk (or a catalog entry for `get_farm_plan_status`, which already returns every plan at `registry/farm-plan.ts:100-120`); `FarmPlanDeskView` currently models one plan (`protocol.ts:1652-1669`).
- Variance fields in the desk slice: `actualRevenueCents`, `actualExpenseCents`, `revenueVarianceCents`, `expenseVarianceCents`, `marginVarianceCents`, `upcomingObligationCents`, `equityCents` (`engine/farm-plan.ts:160-169`).
- A stale signal: extend `farmPlanAlerts` (`engine/farm-plan.ts:227-252`) to compare the plan's enterprise set with active domains and expose the alert in `TurnContext`.
- Plan coverage can start client-side by joining `acreageByEnterprise` (`protocol.ts:1660`) with `context.domains` (`protocol.ts:4191-4192`); the missing piece is the engine's reason, not the set.
- `DomainCoverageView` rows (`protocol.ts:2368-2381`) already say present/missing per enterprise and can feed the setup checklist.
- A structured `acreageByEnterprise` input for `record_farm_plan`; the engine parses it (`registry/farm-plan.ts:30-37`) but the form does not offer it (`action-fields.ts:475-483`).
- Pivot recap copy can use `session.horizonDays` (`protocol.ts:1018`) and the phase list (`day-clock.tsx:8, 25-44`), but the added-domain list must come from the settled turn result.
- Purchase preview domain delta needs a would-be activation set; `context.domains` is the current set only (`protocol.ts:4191-4192`).
- Machinery delivery already publishes `leadTimeDays` and `availableDay` (`protocol.ts:2911, 3005-3006`) and should feed the "slots start on delivery" line.

## Accessibility

- Keep the acreage table's caption and `scope` headers (`finance-desk.tsx:764-798`) for the version list and variance table too.
- Plan-id badges are monospace (`finance-desk.tsx:725-727`); their accessible name should read "Plan FARMPLAN-0-1, year 1, revision 2", not the raw id alone.
- Coverage chips need icon + name + state word ("Livestock - Missing"), never colour alone.
- The cents inputs are labelled "Planned revenue" with a "(cents)" unit (`action-inputs.tsx:23-25`) and a money preview below (`594-596`); either label them in dollars or make the unit unmistakable.
- Number steppers are 40 px on small screens (`action-inputs.tsx:552-557, 583-588`), meeting the 44 px target only with surrounding padding.
- The action dialog already guards Escape while dirty (`action-dialog.tsx:219-231`) and the shop traps focus (`shop-dialog.tsx:55`); the plan form and compare inherit both.
- Version compare uses text labels plus an outline; at 360 px old stacks above new with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the player knows a plan is a list of intentions and that enterprises can be added mid-season.
- **Likely misconception:** buying an enterprise automatically updates the plan. The panel currently does nothing to disprove it, because no stale marker appears after a purchase.
- **First success:** record a plan, buy one enterprise, watch its coverage chip flip to Missing, amend, and see the revision chip and the version list.
- **Teaching order:** plan -> purchase -> domain grows -> plan stale -> update -> compare versions.
- **Safe practice:** Practice mode with a cheap machine first; the irreversible land purchase comes last with a second confirmation.

## Usability risks

- **The plan looks current after a pivot** - prevention: stale banner and persistent Update plan chip; recovery: the version list keeps the old plan and the update action.
- **The variance button on an empty plan** - prevention: disable it with "record a plan first"; recovery: the empty-id query falls back to the latest plan (`registry/farm-plan.ts:75-79`), which may be another year's.
- **Cents entered as dollars** - prevention: show a dollars label and the money preview beside the input; recovery: the preview reveals the magnitude before save.
- **Trust risk: the plan's enterprise count disagrees with the Farm board** - prevention: both read the same engine domain set; recovery: a "why is this different" note from `DomainCoverageView`.
- **The version chip is unreadable** - prevention: replace "Revision 2 · supersedes FARMPLAN-0-1" with a human version label; recovery: a tooltip with the full ids.
- **The player looks on the Farm desk and finds no plan** - prevention: link or mirror the panel from the Farm desk; recovery: a pointer in the empty state.

## Emotional experience and pacing

- **Before:** ambition mixed with the fear of breaking something.
- **During:** decisive purchases with clear consequences and a visible plan state.
- **After:** pride in a bigger, still-coherent farm.
- **Peak and ending:** the peak is the receipt that supersedes the old plan and the coverage chips turning Covered; the ending is the version compare showing how far the farm has come. Remove the fear that the pivot quietly invalidated something.

## Juice and feedback moments

- **Enterprise coverage chip flips to Missing** (level 2): the chip fills and the stale banner rises; reduced motion: instant; sound: soft latch, opt-in.
- **Plan superseded** (level 3): the new revision slides in and the old is stamped "day 128 version" with a compare link; reduced motion: static stamp; sound: quiet stamp, opt-in.
- **Pivot recap** (level 2): the card counts the added domains and repeats the unchanged season line; reduced motion: static card; sound: none.
- **Variance reveal** (level 1): the planned/actual columns settle with tabular numbers; reduced motion: no count-up; sound: none.

## Open questions

- Should a purchase be blocked until the plan is updated, or is a persistent stale banner enough?
- How many plan versions stay visible before archiving, and does Restore create a new revision or reopen the old one?
- Is land best taught as a plan-coverage change or as a separate expansion lesson?

## Acceptance criteria

- [ ] A student can pivot and re-baseline the plan without reading JSON or a tool name.
- [ ] Each pivot purchase (livestock, bees, machinery, land) activates its enterprise only through a real purchase action and appears on the Farm board or a domain desk.
- [ ] A recorded plan is never silently invalidated; after a pivot the panel shows a stale warning and an explicit update action.
- [ ] A revised same-year plan supersedes the old one as the baseline while the old version stays inspectable and restorable.
- [ ] The pivot recap states that the season length and phase structure are unchanged.
- [ ] Incomplete enterprise setup is surfaced as a plain checklist, never as a working enterprise card.
- [ ] The purchase dialog shows price with unit, cash after, the domain delta and the plan consequence (and changed acreage for land) before confirm, and ends in an in-dialog receipt with the plan status.
- [ ] The variance table shows planned, actual and variance with units, or an honest not-published note.
- [ ] Head counts and parcels are bounded pickers fed from served lists; no purchase requires a typed id.
- [ ] At 360 px the version compare stacks with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialogs open.
- [ ] A test names the pivot: buying one enterprise leaves the plan stale, updating supersedes it, and the old version stays inspectable.

## Core dependencies (out of scope)

- Domain activation from state presence and the fixed tick-system list are engine-owned; the UI displays them.
- Plan persistence, versioning and supersession rules are engine-owned (`engine/farm-plan.ts`); the UI mirrors them and never edits history.
- Purchase routing, delivery and setup requirements are engine state; the UI does not assume a purchase is instantly productive.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
