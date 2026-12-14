# Water-right acquisition - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-03-water-right-acquisition.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `buy_water_right` exists with a real cost formula, drought and cash gates, and the bought right shows up in the Water desk and records, but the purchase is a schema form with a free-text source, no price lines, no feasibility checklist and no renewal dossier, so sizing is guesswork until the engine answers.

## What the prompt asks for

- A water right as an understandable, dated asset: `WR-<field>`/`WELL-<field>`, acres, annual limit, expiry and remaining volume.
- The price as plain line items before purchase so a student can reason about limit, flow, years and acres.
- A feasibility check before money moves, never taking cash for an application that cannot work.
- Renewal taught: an expiring right turns irrigation off, with a reminder before it lapses.
- Every refusal non-destructive, specific and paired with the next valid action.
- Guided: Water card -> Rights, a right dossier per field, suggestion cards, inbox reminder and journal receipt.
- Manual: `buy_water_right` under More Tools -> Water, a `Holdings > Water rights` list, and a field-card `Acquire right` action.
- AI cockpit: a Water rights job view with the application, feasibility rows, price lines and the accepted or refused call.
- Wizard steps for field/source, sizing and review; a price breakdown card; an expiry line with days; a pass/fail checklist whose failing row expands to its fix.
- Accessibility: keyboard wizard with progress and focus trap, icon+text pass/fail, grouped money digits, a plain-language summary of the breakdown, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rights list: id, field, source, acres, limit, remaining, expiry, status | partial | partial | no | `water-desk.tsx:694-731` (id, remaining, acres, expiry, limit, used) and renewals table `733-825`; no source glyph or status column |
| Entry from field chip, Water card or Shop | partial | partial | no | `buy_water_right` appears only in Water desk quick actions (`water-desk.tsx:421-430`); the field desk tool filter excludes rights (`field-desk.tsx:13-14`); the shop has no water tab (`shop-dialog.tsx:8`) |
| Wizard step 1: field + source cards with reliability and tariff | no | no | no | Generic schema form (`action-dialog.tsx:155-250`); `sourceId` is free text because `entity-options.ts:46-57` has no source options |
| Sizing: acres, annual limit, years with live helper | partial | partial | no | Inputs come from the schema (`water.ts:316-420`); `acres` is validated then listed as ignored (`water.ts:359-366`); years capped at 10 (`water.ts:48`) |
| Price breakdown as line items | no | no | no | Cost is computed only inside the tool (`water.ts:375-380`); nothing shows it before submit |
| Expiry line with days and reminder date | partial | partial | no | Expiry shown as `expires year N` (`water-desk.tsx:718-720`) and days left in renewals (`794-804`); no reminder date |
| Feasibility checklist with fixes | partial | partial | no | Dry-run preview returns code and details (`manager.ts:697-760`; `action-dialog.tsx:250-330`); no pass/fail rows, no fixes |
| Right dossier with history and Renew | partial | partial | no | Records browser `water-desk.tsx:1216-1305`; no irrigation history per right and no renew button |
| Refusal non-destructive with next action | partial | partial | no | Engine notice `water-rights.ts:1720-1740`; `WATER_REJECTION_SENTENCES` `observe-alerts.ts:3097-3114`; the client shows a generic outcome banner |
| Inbox reminder before expiry | no | no | no | `namedDeadlines` has no water entry (`observe-alerts.ts:506-538`); the refusal only fires when an order fails (`water-rights.ts:1720-1740`) |
| AI rights view: application, rows, price, verdict | no | no | partial | `decision-trace.ts:20-83` has no `buy_water_right` prefix, so it groups under `other`; raw transcript at `RunDetail.tsx:553` |
| Empty state | partial | - | - | `water-desk.tsx:698-700` "No water-right records reported." |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The purchase form never shows a price: the three-part formula (annual limit x 2,500¢, flow x 100¢, acres x 1,000¢, all x years, `water.ts:375-380`) is only visible after a preview or a refusal.
- `sourceId` is a text field; catalog source ids are not offered, so a typo yields `UNKNOWN_SOURCE` (`water.ts:320-330`) instead of a choice between Well and River cards.
- `acres` is validated (`water.ts:326-340`) and then ignored: the right always covers the whole field (`acquireWaterRight` uses `field.acres`, `water-rights.ts:246-252`; `ignoredArgs` `water.ts:359-366`). The prompt's "covers 40 acres - the field is 55" can only come from a stale right, never from sizing.
- `energyCostCentsPerKwh` passed by a player is ignored (`water.ts:359-366`); the tariff is fixed from the catalog at purchase (`water.ts:445-455`).
- Re-purchasing replaces the right and resets `usedMl` to 0 with expiry `yearIndex + years` (`acquireWaterRight` filters by id, `water-rights.ts:258-270`; `expiresYearIndex` `252`). The UI calls this "Renew" nowhere and never warns that mid-year use resets.
- Expiry silently disables irrigation: `ensureFieldWater` returns undefined for an expired right (`water-rights.ts:203-205`), and the order then fails with `WATER_RIGHT_EXPIRED` (`water-rights.ts:1720-1740`). The only advance notice is a days-left badge in a table.
- No reminder: water rights are absent from named deadlines (`observe-alerts.ts:506-538`) and from alerts until an order fails.
- The drought gate (`SOURCE_UNAVAILABLE_DROUGHT`, `water.ts:404-420`) is only discovered at purchase; source choice shows no drought state.
- The insufficient-funds refusal names `borrow_operating_line` (`water.ts:382-390`) but not the gap or how many years are affordable.

## Proposed UX

- **Right dossier (Water desk -> Rights):** one card per field with `WELL-2`/`WR-2`, source glyph, field chip, "40 ac", an annual bar "12.3 / 25 ML left", expiry as year and days plus the reminder date, tariff, and `Renew`.
- **Purchase wizard (3 steps) launched from the dossier, the Water card `Buy a right` or a field-card `Acquire right`:**
  1. **Field and source:** field picker with acres; Well/River cards showing today's reliability in words, tariff, drought-adjusted deliverable flow and a "cut off today" note when it applies.
  2. **Sizing:** acres capped at field size with "covers N of M acres", annual limit with a "typical for this field" hint, years stepper 1-10 with the per-year cost beside it, and a live helper "enough for about 3 passes at flowering".
  3. **Review:** price lines in words ("Annual limit 25 ML x 2,500¢ x 3 years = 187,500¢", "Flow 150 LPM x 100¢ x 3 years = 45,000¢", "Acres 40 x 1,000¢ = 40,000¢", bold total), the expiry line "Expires at the start of year 4 (in 1,096 days)", and a feasibility checklist.
- **Feasibility checklist rows:** parcel can be irrigated, acres cover the field, cash covers the total, no active burst, source not drought-cut. Each row is icon + sentence; a failing row expands to its fix and stays visible after a refusal.
- **Renewal:** `Renew` pre-fills the wizard and the review states the consequence in one sentence: "This replaces your current right: 12.3 ML remaining resets to 25 ML and expiry moves to year 4."
- **Field card:** a `Water: Well right · 0.9 ML left` chip plus `Acquire right` when none exists.
- Primary flow: field chip -> wizard -> source card -> sizing -> review -> confirm -> dossier slides in, field chip changes and the journal line posts the cash delta once.

## Data and server needs

- Source choices from the already-projected `waterBudget.sources` (`observe-alerts.ts:3296-3352`: id, sourceType, reliability, availability factor, reliable flow, cost per ML, recommended) instead of free text.
- Right facts from `WaterAllocationState` (`water-state.ts:8-29`): acres, annual limit, used ML, expiry year, tariff, curtailment; records already carry most fields (`records.ts:1-60`), add `daysUntilExpiry` and the reminder date.
- Publish the price lines or their inputs (`annual_limit_ml`, `max_flow_lpm`, `acres`, `years`) in the preview details; `PreviewResult.details` (`protocol.ts:1240-1248`) is flat key-value only.
- Add renewal reminders to `SessionDetail.inbox` (`protocol.ts:1253`) or to `namedDeadlines` (`observe-alerts.ts:506-538`).
- Type `TurnContext.fields` (`protocol.ts:1199`) and add a typed `water` desk block (`protocol.ts:931-962`).
- Keep `parcelSupportsIrrigation` (`water-rights.ts:111`) visible in the checklist rather than as a late `NO_WATER_RIGHT`.

## Accessibility

- Wizard is keyboard navigable with a step list (`ActionWizard`, `game-flows.tsx:221-330`), a focus trap (`action-dialog.tsx:64`) and revisitable steps that keep inputs.
- Pass/fail rows carry icon and text, never colour alone.
- Money carries units and grouped digits with `tabular-nums`; the breakdown has a plain-language summary sentence for screen readers.
- Years and limit steppers expose their min/max labels.
- Reduced motion: no step transition animation; the dossier appears instantly.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation needs a right and that a right covers acres.
- **Likely misconception:** a water right is a one-number purchase. The breakdown must show limit, flow, acres and years as separate lines.
- **First success:** size a right, read the bold total, pass the checklist and receive the dossier.
- **Teaching order:** field and source, sizing, price lines, feasibility, then expiry and renewal.
- **Safe practice:** the wizard can be cancelled with no change, and the first right is bought with a guided default (source recommended by the engine, one year).

## Usability risks

- **Buying a right too small for the field** - prevention: the live "covers N of M acres" line; recovery: raise acres before confirm (today the engine just validates).
- **Not noticing expiry** - prevention: expiry with days and the reminder date plus an inbox reminder; recovery: renew from the dossier, with the reset consequence stated.
- **Ignoring a failed feasibility row** - prevention: each row expands to its fix; recovery: the failed row stays after refusal.
- **Reading the price as one opaque fee** - prevention: line items in words; recovery: the total is restated with a summary sentence.
- **Renewing mid-year without knowing usage resets** - prevention: the review sentence; recovery: the dossier shows the old and new limit and expiry.

## Emotional experience and pacing

- **Before:** serious, permit-like.
- **During:** sizing deliberation while the checklist builds confidence.
- **After:** ownership pride at the dossier; fairness when refused.
- **Peak and ending:** the right appearing on the field card is the peak; the renewal reminder is the ending. Remove confusion about what was bought.

## Juice and feedback moments

- **Right purchased** (level 2): the dossier slides out and the field chip changes from `No right` to `Well right`; reduced motion: instant; sound: paper stamp, opt-in.
- **Checklist row passes** (level 1): the icon flips to pass with its sentence; reduced motion: same; sound: none.
- **Application refused** (level 1): the failed row stays highlighted with its fix; reduced motion: same; sound: none.

## Open questions

- Do students reason about acres x limit x years, or just accept the guided default?
- Is expiry clearer as a day count or as a year number?
- Should renewals be prompted automatically or always be a manual decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy a right from a field card without reading JSON or a tool name.
- [ ] The price is broken into understandable lines before purchase.
- [ ] The covered acres and expiry are shown before and after purchase.
- [ ] A failed feasibility row is specific and offers the next action.
- [ ] A refused application posts no cash.
- [ ] The right appears in Holdings and on the field card immediately.
- [ ] Expiry produces an inbox reminder before it lapses.
- [ ] Renewing extends expiry, shows the new date and warns when usage resets.

## Core dependencies (out of scope)

- The price formula components and source flow/limit values are catalog and engine truth (`water.ts:375-380`; `catalog/water.ts`); the UI renders the lines.
- Expiry arithmetic and the year boundary are engine rules (`water-rights.ts:190-260`).
- Feasibility gate order and rejection codes are engine rules (`water-rights.ts:643-780`); the UI maps them to sentences.
- NAV treatment of rights is engine scoring.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The purchase form never shows a price: the three-part formula (annual limit x 2,500¢, flow x 100¢, acres x 1,000¢, all x years, `water.ts:375-380`) is only visible after a preview or a refusal. - still open
  - `sourceId` is a text field; catalog source ids are not offered, so a typo yields `UNKNOWN_SOURCE` (`water.ts:320-330`) instead of a choice between Well and River cards. - still open
  - `acres` is validated (`water.ts:326-340`) and then ignored: the right always covers the whole field (`acquireWaterRight` uses `field.acres`, `water-rights.ts:246-252`; `ignoredArgs` `water.ts:359-366`). The prompt's "covers 40 acres - the field is 55" can only come from a stale right, never from sizing. - still open
  - `energyCostCentsPerKwh` passed by a player is ignored (`water.ts:359-366`); the tariff is fixed from the catalog at purchase (`water.ts:445-455`). - still open
  - Re-purchasing replaces the right and resets `usedMl` to 0 with expiry `yearIndex + years` (`acquireWaterRight` filters by id, `water-rights.ts:258-270`; `expiresYearIndex` `252`). The UI calls this "Renew" nowhere and never warns that mid-year use resets. - still open
  - Expiry silently disables irrigation: `ensureFieldWater` returns undefined for an expired right (`water-rights.ts:203-205`), and the order then fails with `WATER_RIGHT_EXPIRED` (`water-rights.ts:1720-1740`). The only advance notice is a days-left badge in a table. - still open
  - No reminder: water rights are absent from named deadlines (`observe-alerts.ts:506-538`) and from alerts until an order fails. - still open
  - The drought gate (`SOURCE_UNAVAILABLE_DROUGHT`, `water.ts:404-420`) is only discovered at purchase; source choice shows no drought state. - still open
  - The insufficient-funds refusal names `borrow_operating_line` (`water.ts:382-390`) but not the gap or how many years are affordable. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
