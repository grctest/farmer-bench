# Pivot without breaking the farm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The whole-farm plan panel exists in Office > Money with the prompt's empty-state copy, a filed-day stamp, a revision/supersedes badge, three intent rows and a captioned acreage table (`src/_astro/src/components/game/finance-desk.tsx:698-828`), and livestock, bees, machinery and land all exist as real actions. But the pivot itself is invisible to the plan: nothing joins the plan's enterprise map to the active domains, so no stale warning or persistent Update plan chip can appear; the version list, compare and restore are absent; there is no pivot recap, no season-unchanged line and no enterprise checklist in the update form. The plan write's settled receipt carries no plan numbers at all, and after the first filing the panel's Record button opens with `amend` unchecked, which the engine then refuses with a generic message.

## What the prompt asks for

- **Pivot through real purchases:** livestock, bees, machinery and land activate only through concrete shop actions, each with a real effect.
- **Plan stays valid:** the recorded whole-farm plan is never silently discarded; it is either still valid or explicitly re-baselined by the player.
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
| Read the recorded plan (summary, filed day, version) | yes | yes | partial | `FarmPlanCard` (`finance-desk.tsx:698-828`, rendered at `1230`); `farmPlanSummary` (`farm-plan-panel.ts:48-83`); `FarmPlanDeskView` (`protocol.ts:1788-1805`); the agent can call `get_farm_plan_status` (`registry/farm-plan.ts:100-119`) |
| Version list, compare, restore | no | no | partial | Only the latest plan is projected (`observe.ts:4021`; `observation.ts:1964-1996`); the engine keeps up to 12 (`foundation-seams.ts:11`) and `get_farm_plan_status` returns all of them (`registry/farm-plan.ts:114`), but there is no catalog entry (`action-catalog.ts:1413-1429`) and no list/compare component |
| Enterprise coverage chips (Covered / Missing / Stale) | no | no | partial | The panel never reads active domains (`finance-desk.tsx:698-828`); `context.domains` exists (`protocol.ts:4737-4738`) and `DomainCoverageView` has present/missing rows (`protocol.ts:2510-2536`) but only in the Integrity desk (`integrity-desk.tsx:326-411`) |
| Stale warning and persistent Update plan action | no | no | partial | `farmPlanAlerts` only reports unfiled and amended (`engine/farm-plan.ts:227-252`); no stale state exists in the desk or panel (`farm-plan-panel.ts:18-31`) |
| Pivot recap stating the season is unchanged | no | no | no | The journal groups by day and phase only (`journal-panel.tsx:314-320`); `FarmDelta` has cash, inbox, alerts and deadlines only (`feedback.ts:5-22`); the Enterprises recap is end-of-season (`season-recap.tsx:213-224`) |
| Purchase preview: cost, cash after, domain delta, plan impact, acreage | partial | partial | partial | Livestock and machinery summaries show price and cash after (`action-summary.ts:230-318`); no plan or domain line anywhere (`action-summary.ts:466-484`); land's dry-run rows carry acres/price/total (`leases.ts:1013-1036`) but no summary line |
| In-dialog receipt with plan status (new version and day) | no | no | partial | The receipt stage exists (`action-dialog.tsx:1043-1134`), but settled receipts keep only top-level primitives (`manager.ts:337-351, 1016-1058`), so `{plan, budget}` renders nothing; no plan flavor line (`action-dialog.tsx:1028-1041`) |
| Plan update form: enterprise checklist, new enterprise pre-checked | no | partial | partial | Curated fields are three cents inputs, `amend` and `note` (`action-fields.ts:1081-1113`, `487-495`); `acreageByEnterprise` is accepted by the engine (`registry/farm-plan.ts:30-37`) but is dropped by the guided dialog (`action-catalog.ts:2435-2446`) and read as a plain string in Manual (`schema-form.tsx:742-813`) |
| Incomplete enterprise setup surfaced or blocking | partial | partial | partial | Empty states exist: "No herds on the farm yet." (`animals-desk.tsx:3262`), "No housing capacity reported." (`animals-desk.tsx:3293`), "No hives yet." (`apiary-desk.tsx:390, 628, 750`); housing headroom (`animals-desk.tsx:2268-2271`); the plan update is never blocked (`engine/farm-plan.ts:94-157`) |
| Bounded pickers from served lists, no typed ids | partial | partial | partial | Species is a served select (`entity-options.ts:196`), machinery too (`197-202`); `head` has min 1 but no max (`action-fields.ts:600-606`); bee colony id is optional typed text (`action-fields.ts:878-881`); variance `planId` allows custom text (`action-fields.ts:1114-1120`) |
| Enterprises strip on the Farm board | partial | partial | partial | The board shows fields, herds, buildings and apiary only (`view-model.ts:153-154, 323-341`); active domains are a collapsed details on the Farm desk (`farm-desk.tsx:622-643`) |
| Variance readout (planned/actual/variance, obligations, equity) | no | partial | partial | The panel hard-codes `variancePublished: false` (`farm-plan-panel.ts:28-30, 80-81`); the engine computes it (`engine/farm-plan.ts:160-201`); the tool's settled answer renders nothing (`manager.ts:337-351`) |
| Compare a pivot season with a no-pivot season under the same seed | partial | partial | no | Compare aligns NAV/cash and flags seed and ruleset (`CompareScreen.tsx:123-204`, `127-131`, `142-152`); no enterprise mix or plan comparison |
| Season shape stated as unchanged after the pivot | partial | partial | partial | Day clock shows phase/day/horizon (`day-clock.tsx:26-52`), season ribbon shows position (`season-journey.tsx:13-40`), `horizonDays` is in the session (`protocol.ts:1072-1106`); no recap says it stayed the same |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" means what the agent can call or read through tools and `TurnContext`.

## Gaps

Resolved since the last run: the previous report's warning that the empty variance query could reach another year's plan no longer holds in the current code - `latestFarmPlan` filters to the current year (`src/farmbench/engine/farm-plan.ts:204-224`) and the variance tool calls it with no year override (`src/farmbench/tools/registry/farm-plan.ts:73-86`). No other issue it raised is fully resolved; each is re-verified below against today's code with current line numbers.

- **[Critical] A pivot purchase never makes the plan stale, and nothing persists an Update plan action.** `FarmPlanSummary` has no coverage field (`farm-plan-panel.ts:18-31`), the panel joins nothing with active domains (`finance-desk.tsx:698-828`), and the only plan alerts are unfiled/amended (`engine/farm-plan.ts:227-252`). Active domains are published (`protocol.ts:4737-4738`) and shown only as a collapsed details on the Farm desk (`farm-desk.tsx:622-643`); the engine never compares the plan's enterprise map with them (`engine/farm-plan.ts:94-157`). Buy a herd, hives, a machine or a parcel and the plan panel still reads "Original filing" with no warning - the prompt's central "never silently invalidated" promise is unmet, even though the plan data itself is retained.
- **[High] The plan's version history is unreachable.** Only the latest plan is observed (`observe.ts:4021`), modelled (`protocol.ts:1788-1805`) and shown (`observation.ts:1964-1996`). `get_farm_plan_status` returns every plan (`registry/farm-plan.ts:114`) but has no action-catalog entry (`action-catalog.ts:1413-1429`), so it appears only as a generic specialist row (`action-catalog.ts:2693-2717`), and its settled receipt drops `plans` and `current` because they are not top-level primitives (`manager.ts:337-351, 1016-1058`). There is no compare or restore UI at all, so the old plan is kept by the engine but invisible to the player.
- **[High] The update form cannot express the pivot.** The guided form offers planned revenue, planned expense, capital intent, `amend` and `note` (`action-fields.ts:1081-1113`, `487-495`). `acreageByEnterprise` is in the generated schema (`input-schema-fallbacks.json`, `record_farm_plan` key list; `input-schema-fallbacks.ts:1836-1858`) but has no declared object properties, so the guided dialog drops it (`action-catalog.ts:2435-2446`) and Manual renders it as a plain text input whose string value the registry ignores (`schema-form.tsx:742-813`; `registry/farm-plan.ts:30-38`). No enterprise checklist, no pre-checked new enterprise, no totals preview, no version preview.
- **[High] A purchase dialog never names the plan.** The Shop has no plan copy (`shop-dialog.tsx:211-715`), and `actionSummaryLines` has no plan or domain-delta lines (`action-summary.ts:466-484`). Bees route to a 14-option `manage_bees` select with no site or hive-count inputs and no action preselected (`shop-dialog.tsx:369-376`; `action-fields.ts:249-263, 876-882`). Land has no Shop tab (`shop-dialog.tsx:17-32`) and is bought from Office > Land (`action-catalog.ts:1247-1253`), where the dry-run returns acres, price, closing costs and total (`leases.ts:1013-1036`) but the summary above Review shows no acreage-before/after line. A would-be domain set does not exist: `context.domains` is the current set only (`protocol.ts:4737-4738`).
- **[High] The plan write ends on an empty receipt.** `record_farm_plan` returns `{plan, budget}` (`registry/farm-plan.ts:39-57`) and settled receipts keep only top-level primitives (`manager.ts:337-351, 1016-1058`), so after "Do it" the player sees no plan id, no revision, no filed day and no budget. There is no plan-specific receipt flavor (`action-dialog.tsx:1028-1041`). The only numbers appear in the pre-commit preview as flattened dotted keys (`preview-details.ts:20-64`), e.g. `plan.plannedRevenueCents`, unformatted.
- **[Medium] After the first filing, the panel's Record button re-opens with `amend` unchecked and the engine refuses it.** The panel passes `amend: plan.versionTone === 'revised'` (`finance-desk.tsx:741-743`); for an original plan that is `false`, and `recordFarmPlan` rejects a second non-amend plan for the year (`engine/farm-plan.ts:110-118`). The tool returns `{state, code, data: {}}` (`registry/farm-plan.ts:51-57`), so the only explanation is the generic "A precondition blocked this action..." (`language.ts:46-47`). The same happens when opening Record from the amended alert, which carries no `amend` prefill.
- **[Medium] The variance answer is unreachable in the dashboard.** The panel always says "not published in this desk slice" (`farm-plan-panel.ts:28-30, 80-81`) although the engine computes actual/variance/obligations/equity (`engine/farm-plan.ts:160-201`); the tool's settled details are empty (`manager.ts:337-351`); and on an empty plan the button still runs with `planId: ''` (`finance-desk.tsx:804-825`), which resolves to `latestFarmPlan` and returns `NOT_FOUND` when no plan exists (`registry/farm-plan.ts:73-86`).
- **[Medium] There is no pivot recap.** Turn journal lines are tool code only (`GameScreen.tsx:527-583`), the journal groups by day and phase (`journal-panel.tsx:314-320`), `FarmDelta` tracks cash/inbox/alerts/deadlines but no domains or enterprises (`feedback.ts:5-22`), and the Enterprises recap is end-of-season (`season-recap.tsx:213-224`). Nothing counts added domains, cards or chores, and nothing repeats the season length.
- **[Medium] Nothing states the season shape is unchanged.** The day clock and season ribbon show position (`day-clock.tsx:26-52`; `season-journey.tsx:13-40`) and `horizonDays` is published (`protocol.ts:1072-1106`), but no pivot or purchase surface says the day count, four phases and ruleset are untouched. The player can only infer it.
- **[Medium] There is no Enterprises strip on the Farm board.** The board shows fields, herds, buildings and apiary (`view-model.ts:153-154, 323-341`; `farm-board.tsx:24-28`); machinery and land never appear there. Active domains are tucked into a collapsed details (`farm-desk.tsx:622-643`), and the only enterprise table is in the Integrity desk (`integrity-desk.tsx:326-411`).
- **[Medium] The Farm plan lives only in Office > Money, under a name that collides with the chore plan.** It is rendered in `FinanceDesk` (`finance-desk.tsx:1230`) inside the Money tab (`office-dialog.tsx:264-293`, `276`). The tray's "Plan" tab is the chore plan (`tray-tabs.ts:2-17`; `GameScreen.tsx:1124-1153`; `plan-tray.tsx:36-45`), so "plan" means two different things with no disambiguation.
- **[Medium] No incomplete-enterprise checklist and no block on the plan update.** The animals desk shows empty herd/housing states and headroom (`animals-desk.tsx:2268-2271, 3262, 3293`), the apiary shows "No hives yet." (`apiary-desk.tsx:390, 628, 750`), and the Integrity coverage table lists present/missing (`integrity-desk.tsx:326-411`). But the purchase dialog never lists the missing pen, hive site or delivery day before confirm, and `recordFarmPlan` accepts any plan regardless of enterprise setup (`engine/farm-plan.ts:94-157`).
- **[Medium] No same-seed pivot/no-pivot enterprise comparison.** CompareScreen aligns NAV and cash by day and flags seed and ruleset mismatch (`CompareScreen.tsx:123-204`, `127-131`, `142-152`); it never shows which enterprises each run activated or which plan each filed. The end-of-season `EnterpriseRecap` data (`season-recap.ts:25-36, 1197-1216`) is not part of the compare view.
- **[Low] `get_farm_plan_status` is not a first-class guided action.** Only record and variance are in the catalog (`action-catalog.ts:1413-1429`); status is reachable through the generic tool index (`action-catalog.ts:2693-2717`; `tool-index-dialog.tsx:89-98`) where its answer is mostly flattened dotted rows.
- **[Low] The plan id badge and version text are machine-shaped.** The badge shows the raw id in monospace and the version reads "Revision 2 · supersedes FARMPLAN-0-1" (`finance-desk.tsx:723-732`); the accessible name of the badge is just the id, with no year or status.
- **[Low] Plan actions land in the journal's "other" category.** `record_farm_plan` and `get_farm_plan_variance` match none of the crop/animal/money patterns (`language.ts:1081-1105`), so the money filter hides them.
- **[Low] Number steppers are 40 px at small widths.** `size-10 sm:size-7` on both nudge buttons (`action-inputs.tsx:733-741, 771-779`), below the 44 px target; the number field itself is `min-h-10` (`749`).
- **[Low] The amended alert never clears, and the plan note is never shown.** `farmPlanAlerts` returns the amended alert for any plan with a `supersedes` for the rest of the year (`engine/farm-plan.ts:244-252`), and the note is carried in the slice (`protocol.ts:1801`) but not rendered (`finance-desk.tsx:698-828`).

## Proposed UX

- **Make the plan a Farm-desk citizen, not an Office secret.** Mirror a compact plan card on the Farm desk/Home tray (or link from the board header): current version, filed day, coverage chips and the Update plan action. Rename the chore tray to "Chores" so "Plan" means the whole-farm plan.
- **Coverage chips:** one row per enterprise in `context.domains ∪ plan.acreageByEnterprise`: icon + name + state word ("Livestock - Covered", "Bees - Missing", "Machinery - Stale"). A missing enterprise means active but absent from the plan; a stale one means the plan mentions it but the farm no longer has it. Keep the state word visible, never colour alone.
- **Stale banner:** when the sets differ, grey the old plan and show "Recorded before your pivot on day 128 - missing Livestock, Machinery" with the missing/accepted list and an **Update plan** button that persists until a revision supersedes the plan. The same button rides in the purchase receipt and the amended alert.
- **Version list:** a compact table under the acreage table with Day, Version, Enterprises, Revenue/Expense/Capital, Status (current/superseded) and Compare / Restore. Restore opens the update form seeded from that version; it records a new revision and never edits history.
- **Version compare:** old above new at 360 px (side by side only when there is room), differences marked with text labels plus an outline; each row is field, old value, new value, "changed" word.
- **Update plan form:** seeded from the current plan and active domains, with each enterprise a checkbox plus an acreage number, the newly active enterprise pre-checked, intention fields and a note; `amend` is implied (no checkbox in the common path), and the preview shows the new totals, the enterprise diff and "This will file revision N on day D".
- **Purchase preview block:** in the Review step, a "Plan impact" section: "Livestock is not in your plan - you'll be asked to update it", the domain delta ("Adds the Livestock enterprise"), for machinery "Slots start on delivery, day D", and for land "Acreage 640 -> 720 ac; every plan number is based on this". Then the in-dialog receipt ends with "Plan needs updating" plus **Update plan** and **Done**.
- **Pivot recap:** a journal card "You added Livestock and Machinery on day 128. The season still runs 365 days in the same four phases." with the cost total and a link to the plan.
- **Incomplete setup:** before the pivot settles, a plain checklist in the dialog ("Pen: missing - build one", "Hive site: missing - choose one", "Delivery: day 132 - wait") with the build/wait actions; the plan update stays blocked until the checklist clears, and the enterprise card says "not working yet: no pen".

Primary flow:

1. The player reads the plan on the Farm desk: filed day, version, coverage chips and intentions.
2. They buy a herd or machine; the Review block names the enterprise, the cost, the cash after, the domain delta and the plan consequence.
3. The receipt says the plan needs updating; the plan card flips the enterprise to Missing and the Update plan chip stays.
4. Update plan opens the seeded checklist; the preview shows old versus new totals and the revision to be filed.
5. Saving ends on a receipt naming revision N, the day and the new baseline, with Compare and Done.
6. The journal carries the pivot recap, and the version list keeps the old plan inspectable and restorable.

## Data and server needs

- A versions slice for the desk: `FarmPlanDeskView` currently models one plan (`protocol.ts:1788-1805`) built from `latestFarmPlan` (`observe.ts:4021`; `observation.ts:1964-1996`). Either extend it with `versions: FarmPlanDeskView[]` (day, revision, supersedes, totals, acreage, status) or add a catalog entry for `get_farm_plan_status`, which already returns all plans (`registry/farm-plan.ts:100-119`).
- A stale signal: at minimum join `acreageByEnterprise` (`protocol.ts:1796`) with `context.domains` (`protocol.ts:4737-4738`) client-side; better, extend `farmPlanAlerts` (`engine/farm-plan.ts:227-252`) to compare the sets and return the missing/extra lists, and have `get_farm_plan_status` return the alert rows instead of only a count (`registry/farm-plan.ts:114-117`).
- Variance fields in the desk slice: `actualRevenueCents`, `actualExpenseCents`, `revenueVarianceCents`, `expenseVarianceCents`, `marginVarianceCents`, `upcomingObligationCents`, `equityCents` (`engine/farm-plan.ts:160-169`), so `farmPlanSummary` stops hard-coding `variancePublished: false` (`farm-plan-panel.ts:80`).
- Flat, player-readable receipt details for the plan tools: either return top-level scalars from `record_farm_plan` and `get_farm_plan_variance` (`registry/farm-plan.ts:39-57, 87-96`) or teach the receipt to format nested records - today `primitiveDetails` drops them (`manager.ts:337-351`, used at `1016-1058`).
- A structured `acreageByEnterprise` input: a key/value editor with enterprise names from `context.domains` plus a number per row. The guided dialog drops an object without declared properties (`action-catalog.ts:2435-2446`) and Manual's text input sends a string the registry ignores (`schema-form.tsx:742-813`; `registry/farm-plan.ts:30-38`).
- A would-be domain set for purchase previews. `context.domains` is the current set only (`protocol.ts:4737-4738`); the preview needs either the engine's expected activation per purchase or a client-side "this purchase adds X" mapping kept honest with an explicit "expected" label.
- Pivot recap inputs: the added domains and records. `FarmDelta` (`feedback.ts:5-22`) has no domain/enterprise fields; extend the snapshot with `context.domains` and record counts, and use `session.horizonDays` (`protocol.ts:1072-1106`) plus the phase list (`day-clock.tsx:8-10`) for the unchanged-season line.
- Incomplete-enterprise rows already exist (`DomainCoverageView`, `protocol.ts:2510-2536`), but the reason each enterprise is missing and the action that fixes it (build pen, site hive, wait for delivery) must come from the engine or stay an honest "reason not published".
- Plan id options for the variance form: the plans are not entity records, so `planId` is free text today (`action-fields.ts:1114-1120`). Feed it from the versions slice instead.

## Accessibility

- Keep the acreage table's caption and `scope` headers (`finance-desk.tsx:764-799`) for the version list and the variance table; version compare must use text labels plus an outline, not colour.
- Plan id badges are monospace (`finance-desk.tsx:723-725`); give them an accessible name such as "Plan FARMPLAN-0-1, year 1, revision 2, current" instead of the raw id.
- Coverage chips need icon + name + state word ("Livestock - Missing") and must never rely on the fill colour; the same word should be in the accessible name.
- The cents inputs are labelled with a "(cents)" unit (`action-inputs.tsx:16-40`) and show a dollar preview below (`782-784`) - good; keep that pairing in the new enterprise acreage rows (acres unit plus a total).
- Number steppers are 40 px on small screens (`action-inputs.tsx:733-741, 771-779`), below the 44 px target; the plan-update dialog's checkboxes and confirm buttons must be 44 px.
- The action dialog already guards Escape while dirty (`action-dialog.tsx:262-271`) and traps focus; the plan form and compare inherit that, and the purchase dialog should return focus to the Shop item on close.
- At 360 px the version list must stay a table with no horizontal overflow; the compare stacks old above new; the acreage table already wraps in `overflow-auto` (`finance-desk.tsx:763`).
- No axe run was made (static analysis only); "axe clean with the purchase and plan-update dialogs open" is unverified static.

## Player mental model and learnability

- **Prerequisites:** the player knows a plan is a list of intentions and that enterprises can be added mid-season. Today the panel never teaches either, so the first plan is filed blind.
- **Likely misconception:** buying an enterprise automatically updates the plan. The current panel does nothing to disprove it: no stale marker appears after a purchase, and the version badge keeps saying "Original filing".
- **First success:** record a plan, buy one enterprise, watch its coverage chip flip to Missing, update the plan, and see revision N and the version list in the same day.
- **Teaching order:** plan -> purchase -> domain grows -> plan stale -> update -> compare versions.
- **Safe practice:** Practice mode with a cheap machine first; the irreversible land purchase comes last, already gated by the acknowledgement checkbox (`action-dialog.tsx:787-797, 834-836`).

## Usability risks

- **The plan looks current after a pivot** - prevention: coverage chips, a stale banner and a persistent Update plan chip; recovery: the version list keeps the old plan and offers Update / Restore.
- **The Update plan chip is dismissed without an update** - prevention: the chip lives in the plan card and the receipt until a revision supersedes the plan; recovery: the purchase receipt still carries the action, and the amended alert links back to `record_farm_plan` (`observe-alerts.ts:4623`).
- **The first re-baseline is refused with no reason** - prevention: label the button "Update plan" and default `amend` true whenever a plan exists, with "This replaces FARMPLAN-0-1 as revision 2"; recovery: the dialog names the existing plan and the reason for the refusal (`engine/farm-plan.ts:110-118` currently returns no reason).
- **Cents entered as dollars** - prevention: the "(cents)" unit plus the dollar preview (`action-inputs.tsx:782-784`); recovery: the preview reveals the magnitude before Review.
- **Trust risk: the plan's enterprise list disagrees with the Farm board** - prevention: the plan card, the Enterprises strip and the Integrity coverage table all read `context.domains` / `DomainCoverageView`; recovery: a "why is this different" note naming the engine's activation evidence.
- **The variance button on an empty plan** - prevention: disable it with "record a plan first"; recovery: it must not fall through to a `NOT_FOUND` query (`finance-desk.tsx:804-825`; `registry/farm-plan.ts:73-86`).

## Emotional experience and pacing

- **Before:** ambition mixed with the fear of breaking something - the plan card is buried, so the fear has no counterweight.
- **During:** decisive purchases with clear consequences; today the purchase shows cost but never what it does to the plan, so the decision feels half-informed.
- **After:** pride in a bigger, still-coherent farm - needs the coverage chips turning Covered and a recap that says the season is unchanged.
- **Peak and ending:** the peak is the receipt that supersedes the old plan while the old version stays stamped "day 128 version"; the ending is the version compare showing how far the farm has come. Remove the fear that the pivot quietly invalidated something - currently nothing disproves that fear.

## Juice and feedback moments

- **Enterprise coverage chip flips to Missing** (level 2): the chip fills and the stale banner rises; reduced motion: instant, with the state word already present; sound: soft latch, opt-in.
- **Plan superseded** (level 3): the new version slides in with the old one stamped "day 128 version" and a compare link; reduced motion: static stamp; sound: quiet stamp, opt-in.
- **Pivot recap** (level 2): the card counts the added domains and repeats the unchanged-season line; reduced motion: static card; sound: none.
- **Purchase receipt seal** (level 2): the seal lands on the receipt with the plan-status line; reduced motion: no rotation; sound: none.

## Open questions

- Should a purchase be blocked until the plan is updated, or is a persistent Update plan chip enough? The current code leans toward "reminder only", but nothing even reminds.
- How many plan versions should stay visible before archiving? The engine caps retention at 12 (`foundation-seams.ts:11`); the display and restore policy is open.
- Is land best taught as a plan-coverage change or as a separate expansion lesson? It is the only pivot bought outside the Shop (`action-catalog.ts:1247-1253`) and the only irreversible one.
- Does an enterprise row mean "planned acres" or "enterprise present"? The map is `Record<string, number>` (`engine/farm-plan.ts:27`), so a zero-acre enterprise is indistinguishable from an absent one - which decides how coverage chips should treat a 0.

## Acceptance criteria

- [ ] **Unmet** - A student can complete the core task without reading JSON or a tool name. Evidence: the plan form cannot express the enterprise map, the variance form asks for a typed plan id (`action-fields.ts:1114-1120`), and the only plan numbers in the write are flattened dotted preview keys (`preview-details.ts:20-64`).
- [x] **Met** - Every expensive or irreversible action has a preview and a confirmation. Evidence: the action wizard's Review step (`action-dialog.tsx:470-505`) and the irreversible acknowledgement (`action-dialog.tsx:787-797, 834-836`); land is in `IRREVERSIBLE_TOOLS` (`action-catalog.ts:2497-2513`).
- [x] **Met (generic)** - The result is visible in the journal/inbox and inspectable. Evidence: every turn appends a journal entry (`GameScreen.tsx:527-583`) and an inbox entry (`manager.ts:197-229`); the plan-specific numbers are not in either.
- [ ] **Unmet** - Each pivot purchase activates its enterprise only through a real shop action and appears on the Farm board. Evidence: livestock, bees and machinery do route through the Shop (`shop-dialog.tsx:337-578`), but land is bought from Office > Land (`action-catalog.ts:1247-1253`) and the board shows only fields/herds/buildings/apiary (`view-model.ts:153-154, 323-341`).
- [ ] **Unmet** - A recorded plan is never silently invalidated; after a pivot the player sees a stale warning and an explicit update action. Evidence: no stale state (`farm-plan-panel.ts:18-31`; `engine/farm-plan.ts:227-252`).
- [ ] **Partial** - A revised same-year plan supersedes the old one as the baseline while the old version stays inspectable. Evidence: supersession works in the engine (`engine/farm-plan.ts:129-145`), but the dashboard projects only the latest plan (`observe.ts:4021`; `protocol.ts:1788-1805`).
- [ ] **Unmet** - The pivot recap states that the season length and phase structure are unchanged. Evidence: no recap exists (`journal-panel.tsx:314-320`; `feedback.ts:5-22`).
- [ ] **Unmet** - Incomplete enterprise setup is surfaced as a plain checklist, never as a working enterprise card. Evidence: empty states and headroom exist (`animals-desk.tsx:2268-2271, 3262, 3293`; `apiary-desk.tsx:390`), but there is no checklist and no block (`engine/farm-plan.ts:94-157`).
- [ ] **Partial** - The purchase dialog shows price with unit, cash after, the domain delta and the plan consequence (and changed acreage for land) before confirm, and ends in an in-dialog receipt with the plan status. Evidence: livestock/machine summaries (`action-summary.ts:230-318`), the receipt stage (`action-dialog.tsx:1043-1134`), no plan/domain lines (`action-summary.ts:466-484`), empty plan receipt (`manager.ts:337-351, 1016-1058`).
- [ ] **Partial** - Head counts and parcels are bounded pickers fed from served lists; no purchase requires a typed id. Evidence: species and machinery selects (`entity-options.ts:196-202`), head min 1 with no max (`action-fields.ts:600-606`), bee colony id typed (`action-fields.ts:878-881`), variance plan id typed (`action-fields.ts:1114-1120`).
- [ ] **Unverified static** - At 360 px the version compare stacks with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialogs open. Evidence: no version compare exists; steppers are 40 px (`action-inputs.tsx:733-741, 771-779`); no axe run was made.
- [ ] **Unmet** - A test names the pivot: buying one enterprise leaves the plan stale, updating supersedes it, and the old version stays inspectable. Evidence: the only plan tests are the summary unit test (`farm-plan-panel.test.ts:28-65`) and the desk projection test (`observation.test.ts:1442-1557`); there is no pivot, stale or supersede test.

## Core dependencies (out of scope)

- Domain activation from state presence and the fixed tick-system list are engine-owned; the UI displays them.
- Plan persistence, versioning and supersession rules are engine-owned (`engine/farm-plan.ts`); the UI mirrors them and never edits history.
- Purchase routing, delivery and setup requirements are engine state; the UI does not assume a purchase is instantly productive.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
