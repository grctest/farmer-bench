# Labour-compliance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/83-labor-compliance-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The People desk reads a real labour slice: assessed penalties with notice counts and last-penalty night, unfiled markers, an on-call reserve with bond, and a payroll board with deadline countdown, withheld pay and a per-worker table. `pay_payroll` and `buy_ppe` are Guided Farm actions. But the filing actions themselves are missing: `file_labour_compliance`, `get_labour_status` and `set_labour_reserve` have no catalog entries, so the "status" and "reserve" buttons the desk tries to render (`title={labour.enablingTool}`) silently disappear. There is no employer-obligation card per form, no PPE store showing what each item covers, and no penalty ledger with per-pass sources.

## What the prompt asks for

- An Employer desk with obligations list, payroll card, PPE store and penalty ledger.
- One card per annual filing with year, due date, countdown, status and late penalty.
- A payroll card with wages, review withholding, workers' comp premium, seven-day deadline and separate lines.
- PPE stock that measurably changes the crew's hazard factor.
- A penalty ledger where a duplicate charge appears as two linked lines with sources.
- Bounded filing forms (year select, no free-text form name) and payroll amounts defaulted to the full balance with a partial-payment path.
- Empty, error and receipt states: every action ends in a receipt with `Do another`, and the penalty ledger gains the row on the same screen.
- A season summary reconciling penalties, injuries and compliance costs to cash and NAV.
- Plain dates and countdowns, tabular money, and an honest unavailable state for anything the engine does not publish.

## Current UX support

Legend: yes = named surface; partial = generic form/flat fact; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Obligations list per filing with due date and penalty | partial | no | partial | `src/_astro/src/components/game/people-desk.tsx:949-960` unfiled markers as a flat string list |
| File minimum-wage report / guest-worker plan | no | no | partial | engine `file_labour_compliance` exists; zero entries in `src/_astro/src/game/action-catalog.ts` |
| Status action for the labour desk | no | no | partial | `src/_astro/src/components/game/people-desk.tsx:906-947` uses `labour.enablingTool`, uncatalogued |
| Payroll deadline, wages due, withholding | partial | partial | partial | `src/_astro/src/components/game/people-desk.tsx:1025-1049` deadline badge, wages due, withheld |
| Payroll paid with `pay_payroll` | yes | partial | partial | `src/_astro/src/game/action-catalog.ts:1520-1526`; button `people-desk.tsx:1050-1059` |
| Per-worker payroll detail with dash for missing | yes | partial | partial | `src/_astro/src/components/game/people-desk.tsx:1066-1153` |
| PPE store with hazard coverage | no | partial | partial | `buy_ppe` `src/_astro/src/game/action-catalog.ts:1528-1532`; no store panel |
| Penalty ledger with sources and duplicate lines | partial | no | partial | penalty total + notice count `src/_astro/src/components/game/people-desk.tsx:918-937`; no ledger rows |
| Reserve bond and on-call head | partial | no | no | `src/_astro/src/components/game/people-desk.tsx:961-983`; reserve action uncatalogued |
| Workers' comp premium as a separate line | no | partial | no | no comp line in PayrollBoardCard |
| Season compliance reconciliation | no | no | no | `src/_astro/src/components/game/season-recap.tsx` has no compliance section |
| Crew hazard / coverage chips | partial | partial | no | `src/_astro/src/components/game/workforce-panel.tsx` crew rows |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic only |
| Deal preview before commitment | partial | partial | no | `src/_astro/src/components/game/action-dialog.tsx:516-554`; no owed/cash/deadline/blocked block |

## Gaps

- The status and reserve buttons are keyed to `labour.enablingTool` and `labour.reserveEnablingTool` (`src/_astro/src/components/game/people-desk.tsx:906-911`), and those engine tool names (`get_labour_status`, `set_labour_reserve`) have no Guided Farm catalog entry; the buttons at `:938-947` and `:975-983` never render.
- Unfiled markers are printed as raw strings with the `labour_filing_unfiled:` prefix stripped (`src/_astro/src/components/game/people-desk.tsx:949-959`); there is no per-form card with year, due date, countdown and penalty.
- The penalty line is a total plus a notice count (`:918-937`), not a ledger with a source column; a charge posted by both the compliance and payroll passes cannot be shown as two linked lines.
- `buy_ppe` exists (`src/_astro/src/game/action-catalog.ts:1528-1532`) but there is no PPE store showing stock, unit cost, the hazard covered and exposed crew members.
- The payroll board has no workers' comp premium line and no withholding line; it shows rate, hours, overtime, accrued and withheld (`:1073-1134`).
- No season compliance reconciliation exists in the Season Recap.
- The reserve action is uncatalogued even though the card reads a bond and on-call head; the emergency-resolution path (`resolve_night_emergency`) is likewise absent from the catalog.
- The receipt is generic and labels all detail lines settled (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`); no wages/withholding/premium/penalty itemization.
- The KPI header shows a labour penalty and payroll due at `src/_astro/src/components/game/office-dialog.tsx:449-489`, but filing due days are not in that header.
- There is no visible "estimated vs posted" distinction on penalty figures.

## Proposed UX

- **Employer obligations card** on the existing People desk: one row per annual filing with its name, year, due date, countdown word, status and a read-only late-penalty line. Each row opens its own bounded year form via `ActionDialog`; no free-text form name.
- **PPE store** as a compact table inside the same card: four items with stock on hand, unit cost, hazard covered and the crew members exposed without it; buy opens `buy_ppe` with quantity bounded by cash.
- **Payroll card** stays from `PayrollBoardCard` and gains two separate, read-only lines for withholding and comp premium, the seven-day deadline countdown and a partial-payment toggle that shows the remainder live.
- **Penalty ledger** as a table with source, date and amount; a duplicate charge renders as two linked rows, never one hidden sum. A "dispute" card links to the source.
- **Receipt** for a filing, purchase or payment lists year filed, cleared due date, wages, withholding, premium and penalty as separate lines plus `Do another`; the ledger gains the row on the same screen.
- **Season summary** section reconciling penalties, injuries and compliance costs to cash and NAV.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `file_labour_compliance`, `get_labour_status` and `set_labour_reserve` in the Guided Farm catalog so the People desk buttons resolve; publish filing kind and year in the result details.
- Publish per-filing due day, penalty cap, status and "follow-up charged once" state in `LabourDeskView` (`src/_elysia/app/src/protocol.ts:1900-1912`); today only unfiled markers and totals exist.
- Publish PPE stock per item and the hazard it covers, plus a crew hazard factor, so the store can show what a purchase changes.
- Publish withholding and workers' comp premium as separate payroll lines and each penalty with its producing pass (`compliance` vs `payroll`).
- Keep the "engine owns the penalty math" honesty already in the card (`src/_astro/src/components/game/people-desk.tsx:985-988`); never derive a UI estimate.
- Worker names are published labels; avoid surfacing private identifiers in the ledger (`src/_elysia/app/src/redact.ts:47-95`).

## Accessibility

- Dates are spelled out and countdowns are text ("due in 3 days"), never colour alone; the KPI header already uses a `not-published` basis for missing figures.
- Money is tabular with units; withholding and premium are separate labelled lines.
- Forms are keyboard-complete with inline validation (`src/_astro/src/components/forms/schema-form.tsx:441-455` bounds).
- The penalty ledger is a table with a source column, readable by screen reader.
- Reduced motion removes receipt count-ups (`src/_astro/src/styles/global.css:216`); final values remain.
- 360 px: obligations, payroll card and ledger stack to one column; 44 px targets on File, Buy and Pay; accessible names include the day count; axe clean.

## Player mental model and learnability

- **Prerequisites:** an employer has recurring paperwork and a payday.
- **Likely misconception:** filing once covers forever, or payroll is just wages. The annual reset and the withholding/comp lines must be visible.
- **First success:** pay the first payroll on time and watch the due date clear.
- **Teaching order:** status → payroll → file a report → buy PPE → handle a late follow-up.
- **Safe practice:** practice mode; filings previewed; no penalty charged without a confirmation.

## Usability risks

- **A deadline is missed silently** - prevention: countdown and calendar; recovery: file late and see the penalty.
- **Trust risk: a penalty is charged twice** - prevention: the ledger shows each source and links duplicates; recovery: a dispute card with evidence.
- **PPE is bought but not used** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **One filing is assumed to cover another** - prevention: each form has its own card and year.
- **An estimate is read as a posted penalty** - prevention: "estimated" versus "posted" labels; recovery: the ledger receipt.
- **Pay is disabled with no visible reason** (insufficient cash, nothing owed) - prevention: write the reason under the button; recovery: link to the fix.
- **A partial payment disappears from view** - prevention: the remainder stays on the payroll card with its own countdown; recovery: pay the rest from the same card.

## Emotional experience and pacing

- **Before:** mild anxiety about the mailbox, replaced by a desk that shows the whole picture.
- **During:** the order of a checklist cleared one line at a time; decision surfaces at level 1.
- **After:** relief when payroll clears; a sting when a penalty lands, with its cause named.
- **Peak and ending:** the peak is a full annual cycle with no penalties; the ending is the season summary. Remove arbitrary punishment: every charge names its cause.

## Juice and feedback moments

- **Payroll clears** (level 2): the due chip turns to "paid" and cash and liability rows settle; reduced motion: final rows; sound: soft ledger click, opt-in.
- **Filing accepted** (level 2): the form card stamps "filed" and the countdown disappears; reduced motion: static stamp; sound: none.
- **Penalty-free year** (level 3): the season summary shows a zero-penalty line and the badge fills; reduced motion: static badge; sound: warm tone, opt-in.

## Open questions

- How much payroll math should the player see versus a plain total?
- Should penalties be punitive or primarily teachable?
- How do we make compliance satisfying without making it the whole game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each annual filing is unique per year and shows its due date and penalty.
- [ ] A late filing posts a capped penalty and the follow-up is charged once.
- [ ] PPE stock is visible and changes the crew's hazard factor.
- [ ] Payroll shows the seven-day deadline, withholding and comp premium before payment.
- [ ] A penalty charged by two passes shows both lines with their sources.
- [ ] No raw tool name, JSON or worker id is a primary label.
- [ ] Filing year, payroll amount and PPE quantity are bounded, unit-labelled and defaulted.
- [ ] The payroll preview shows owed, cash, deadline and penalty beside the amount field.
- [ ] Every action ends in a receipt with `Do another`, and the ledger gains the row on the same screen.
- [ ] The desk and payroll dialog render at 360 px without horizontal overflow and pass axe clean.
- [ ] A test names the behaviour: a late filing posts one capped penalty, and a two-part payment posts two receipts summing to the balance.

## Core dependencies (out of scope)

- Filing requirements, due days, penalty caps and follow-up charges are engine rules.
- Payroll settlement, workers' comp premiums and claims are engine/Night truth.
- PPE hazard factors and injury rolls are engine models; the UI shows inputs and results.
- Exposing the three uncatalogued labour tools is a frontend/server action-surface change; the engine tools already exist.
