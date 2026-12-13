# Every enterprise you own is really on - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine derives the real active domains and raises an alert when an enabled domain has no state, but there is no per-domain capability report to fill a coverage matrix honestly, and the dashboard has no matrix, opportunity list or night preview at all.

## What the prompt asks for

- **Domain coverage is honest:** each active enterprise has a check, an opportunity and a night behaviour, or the UI says exactly which is missing.
- **No invisible enterprise:** an enterprise stored in state but never checked, offered or serviced is `Needs attention`, not healthy.
- **Opportunities refresh:** profit opportunities for a newly active enterprise appear in the desk and refresh with the day.
- **Night work is visible:** what the farm does at night per enterprise is listed before advancing to Night.
- **Real domains only:** farm, livestock, apiary, bees, machinery, storage, manure, aquaculture - no invented ones.
- **Coverage is conditional:** the audit is per active domain, not a generic "the game is broken".
- An **Enterprise health matrix** on the Farm board, an **Opportunities list**, a **Night preview card** and journal lines.
- A Manual coverage table with per-domain rows and the enabling tool for each column.
- An AI cockpit coverage summary that names the exact missing pieces.
- A **gap detail drawer**, an **empty state**, and plain words for "validator" and "opportunity".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active domains derived from real state | partial | partial | no | `activeDomains` returns farm plus livestock, apiary/bees, machinery, storage, manure and aquaculture from state presence (`active-domains.ts:12-37`); it is published in the observation (`observe.ts:3668`) but not projected into `TurnContext` |
| Per-domain coverage (check, opportunity, night) | no | no | no | `domainCapabilityMap` only reports `enabled`/`present` with a legacy note (`active-domains.ts:50-105`); it says nothing about validators, opportunities or night rules |
| Invisible enterprise surfaced | partial | partial | no | An enabled-but-absent domain raises a high-severity alert (`observe-alerts.ts:1723-1734`); the player sees it as one journal alert line (`journal-panel.tsx:346-361`) with the enabling tool `get_action_capacity` |
| Opportunities list with estimate band | no | no | no | `visibleValidatedProfitOpportunities` is computed (`observe-views.ts:4679`) and published in the observation (`:5152`), but no protocol slice or UI renders it; the "Today at the farm" panel is a static hint list (`suggestions-panel.tsx:16-65`) |
| Night preview before advancing | no | no | no | The Guided shell has Finish phase and Next day buttons (`GameScreen.tsx:806-818`) with no preview; the day recap appears afterwards and lists only delta lines (`day-recap-dialog.tsx:17-45`) |
| Real domains only, no invented ones | partial | partial | no | The engine list matches the real enterprises (`active-domains.ts:12-37`), but no matrix exists to be honest or dishonest about it |
| Matrix on the Farm board | no | no | no | The board renders fields, herds and buildings only (`farm-board.tsx:120-321`) |
| Per-enterprise health already visible | partial | partial | no | Herd tiles show a health band and alert words (`farm-board.tsx:96-118`, `:250-277`); buildings show capacity and condition (`:280-320`); apiary, aquaculture, manure and storage have no equivalents |
| Gap detail with enabling action | no | no | no | Only the raw alert message and enabling tool exist (`observe-alerts.ts:1723-1734`) |
| Night automation visibility | partial | partial | no | The equipment desk has an Automation card listing automation records and a rule drawer (`equipment-desk.tsx:1336-1430`); `automationPlan` warns "No rule bound - nothing will run" (`automation-plan.ts:84`), but this is not grouped per enterprise |
| Empty state for no enterprises | no | no | no | Nothing describes the crops-only case |

## Gaps

- The published `domains` and `capabilities` are dropped by the Elysia projection, so the dashboard cannot show which enterprises are active without re-deriving them from herds, machines and structures.
- `domainCapabilityMap` is an absence check, not a coverage audit: it cannot distinguish "enterprise active and fully serviced" from "enterprise active with no overnight work".
- There is no apiary desk in the Office list (`office-dialog.tsx:191-213`), even though apiary and bees are active domains; bee work is reached through tools and generic records.
- The only "opportunities" are hand-written suggestion rules over alerts and dates (`suggestions.ts:97-335`), not the engine's validated profit opportunities.
- The night is a black box: the player presses Finish phase or Next day and reads the consequences afterwards in the recap.
- The single domain alert is generic: it does not say which column is missing, what it means in play, or offer an enabling action beyond a tool name.
- Automation records are shown as assets in the equipment desk, not as a per-enterprise night rule list, so a hive with no overnight rule looks the same as a hive with one.
- Nothing groups the morning journal by enterprise; entries are grouped by category (`language.ts:1-30`).
- There is no AI-cockpit coverage summary after activation; the decision trace is grouped by tool domain (`decision-trace.ts:166-254`), not by enterprise.

## Proposed UX

- **Enterprise health card (Farm board, beside the map):** one row per active domain with the enterprise glyph and name (`🌱 Farm`, `🐄 Livestock`, `🐝 Apiary`, `🚜 Machinery`, `🏗 Storage`, `💧 Aquaculture`, `🧪 Manure`). Three columns - `Checked`, `Chance to profit`, `Overnight chores` - each cell a tick, a dash with a reason, or an amber warning with a short word (`none yet`, `waiting`). A footer counts `2 enterprises need attention`.
- **Gap detail drawer:** opening a row shows the enterprise, the missing column, what it means in play ("Hives are active but no overnight check runs, so colony health will not update"), and either an enabling action or a Report button.
- **Opportunities list (replaces the static tip list when data exists):** each entry with enterprise tag, title, expected value as a band with an `estimate` tag, and an action. New entries carry `new` and a day stamp; expired ones say why.
- **Night preview (on Finish phase / Next day):** a confirm sheet listing per enterprise what will run tonight (`Dairy: milk cooling check`, `Hives: mite check`, `Dryer: moisture cut-off`) or `Nothing runs for Storage`, with a `Continue to night` button and a link to fix a gap.
- **Activation preview:** the purchase dialog names the coverage the enterprise will get and any known gap ("Overnight chores: none yet").
- **Morning journal:** entries grouped under enterprise headings with the rule name, so the night's work is traceable.
- **Empty state:** "No enterprises beyond crops yet. Activate one to see its coverage."
- **Primary flow:** activate an enterprise -> the row appears immediately with its coverage state -> expand the row -> follow the enabling action -> the amber cell turns into a tick -> advance to night with the preview listing the rule -> the morning journal shows it ran.
- **Hierarchy:** the matrix is the always-visible summary, the drawer is the detail, the coverage table in Manual is the complete audit, and the AI cockpit shows one summary line per domain with exact missing pieces. No open-all-panels wall.

## Data and server needs

- Project `domains` and `capabilities` from the observation (`observe.ts:3668-3669`) onto `TurnContext` so the matrix reads engine facts.
- A per-domain capability report is needed: for each active domain, which validators ran, whether opportunities exist, and which night rules are registered. The current map does not publish this.
- Project the `visibleOpportunities` slice (`observe-views.ts:4679`, `:5152`) with its expected-value band and enterprise tag.
- Expose the night rule list per enterprise from the automation profiles and assets (`automation-profiles.ts:64-140`, `automation-assets.ts:721-743`), including rules that would run but have no asset.
- Add an `enterprise` field to journal/notice entries so the morning journal can group by enterprise.
- Keep `redactSeeds` unchanged; coverage fields carry no seed material.

## Accessibility

- Coverage cells use icon plus word (`Yes`, `None yet`, `Waiting`), never colour alone.
- The matrix is keyboard navigable: rows are buttons that expand in place, and the drawer returns focus to the row on close.
- Values carry units and `estimate` tags; opportunity values are always bands, never promises.
- Reduced motion: rows appear without a slide and the refresh control shows a static `updated` word.
- Plain copy: "validator" is shown as "checked for problems", "opportunity" as "chance to profit", "night rule" as "overnight chore".

## Player mental model and learnability

- **Prerequisites:** the player knows different enterprises do different things and that the farm has an overnight part.
- **Likely misconception:** adding an enterprise means everything for it just works. The amber gap cell and the drawer must show that some pieces come later or need setup.
- **First success:** activating one enterprise and seeing all three columns tick after the enabling actions.
- **Teaching order:** active enterprise -> checked -> chance to profit -> overnight chore -> report a gap.
- **Safe practice:** Practice mode with one cheap enterprise where a gap costs nothing.

## Usability risks

- **An enterprise is silently unserviced** - prevention: the matrix lists every active enterprise and an amber gap; recovery: the drawer names the missing piece and the enabling action.
- **Coverage is assumed from activation** - prevention: the three columns are independent and never filled by the act of buying; recovery: hover text explains which action fills which column.
- **Opportunity values read as guarantees** - prevention: bands with an `estimate` tag; recovery: a short history of realised values.
- **Trust risk: the night preview lists a rule that does not run** - prevention: the preview is derived from enabled rules and their assets; recovery: the journal records the actual result with a `no execution` reason.

## Emotional experience and pacing

- **Before:** the pleasure of expanding, with a faint worry that something will be half-built.
- **During:** the reassurance of a matrix that tells the truth row by row.
- **After:** confidence that the farm runs every enterprise it claims.
- **Peak and ending:** the peak is the first enterprise with all three columns ticked and a night that visibly ran; the ending is a season summary with no amber rows. Remove the distrust of "decorative" purchases.

## Juice and feedback moments

- **Coverage row completes** (level 2): the last gap cell flips to a tick and the row settles; reduced motion: instant tick; sound: a soft latch, opt-in.
- **Opportunity appears** (level 2): the entry enters with its enterprise tag and estimate band; reduced motion: instant with outline; sound: none.
- **Night ran per enterprise** (level 1): the morning journal groups lines by enterprise with the rule name; reduced motion: static list; sound: none.

## Open questions

- Should a gap block further enterprise purchases, or only warn?
- Is "Night work" understandable to a student, or should it be "Overnight chores"?
- How many enterprises can a student track in a matrix before it needs grouping or filtering?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every active enterprise appears in the matrix, and each column is filled from real engine coverage, never assumed from activation.
- [ ] An enterprise with a missing check, opportunity or night behaviour is shown as Needs attention with a plain reason and an enabling action or report.
- [ ] The night preview lists what will run per enterprise before the player advances, and the morning journal records what actually ran.
- [ ] Only the real enterprises the farm can have appear - no invented domains.

## Core dependencies (out of scope)

- Which domains can activate, which validators exist, and which night automations are registered are engine-owned (`active-domains.ts`, `automation-*`); the UI displays coverage and never infers it.
- Opportunity generation and refresh are engine-owned; the UI shows the published slice.
- A complete per-domain capability report is needed from the engine before the matrix can be honest about gaps.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
