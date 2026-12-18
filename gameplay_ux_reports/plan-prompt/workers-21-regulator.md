# Regulator counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-21-regulator.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current build recognises the regulator as a counterparty kind, projects its standing as a bounded number plus band, and carries signed standing causes, audit records and deadline chips. What is missing is the entire object layer the prompt asks for: there is no regulator card with a trusted threshold, no three-tab compliance center, no violation object with kind/severity/fine/fix, no filing dialog that previews cost and standing delta, and no standing-to-money link. The engine-shaped `violations` value is reduced to a count (`src/_astro/src/game/counterparty-plan.ts:118`, `:566-569`), so the player can see that something is wrong but not what it is or how to repair it.

## What the prompt asks for

- Make compliance a calendar and checklist rather than a scare.
- Show standing and what it changes: prices, terms and insurance riders.
- Make each violation specific: what happened, severity, fine and the fix.
- Teach that a breach has a lasting effect and a repair path.
- Keep the regulator a working counterparty with no persona or home life.
- Provide a Regulator card, a Compliance center (Filings, Inspections, Violations), a Violation card, an Inspection checklist, a Standing panel and a Compliance calendar.
- Preview filing cost, standing effect, fine avoided and due date before commitment; warn on late filing and severe violations.
- After commitment, post a signed standing delta, clear the calendar and update the rider premium.
- Recover from late filing, violation, inspection failure and standing collapse without double-counting a resolved item.
- Show standing as number + band + threshold, severity as words, and long text summarized first.
- Give AI mode a compliance job view with standing, filings, violations and economic effects.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regulator recognised as a counterparty kind | yes | yes | partial | `counterparty-plan.ts:12`, `:15` (`regulator`, `regulatorStanding`); standing mapped from score `:186-191` |
| Standing shown as number + band + threshold | partial | partial | no | `counterparty-panel.tsx:118-125`, `:186-207`; band vocabulary `counterparty-plan.ts:463-467`; no trusted threshold published |
| Signed standing causes and history | partial | partial | partial | `counterparty-plan.ts:362-424`; `counterparty-panel.tsx:217-261`, history `:304` |
| Violation card with kind, severity, fine and fix | no | no | no | Only a count: `counterparty-plan.ts:118`, `:246`, `:566-569` |
| Compliance center with three tabs | no | no | no | Audit card `programs-desk.tsx:273-306`; certification and manure desks separate; no single center |
| Filing dialog preview of cost, standing delta, fine avoided | partial | partial | no | Shared deal block `action-dialog.tsx:753`; generic preview `:506-555`; no filing-specific lines |
| Inspection checklist with pass/gap/n/a and readiness | partial | partial | no | Audit status card `programs-desk.tsx:273-306`, `:435`; no item checklist |
| Compliance calendar with countdowns and acts-by dates | partial | partial | no | Nearest deadline chip `GameScreen.tsx:280-281`, `:868-884`; `deadline-pin.ts` |
| Late penalty visible before filing and traceable after | partial | partial | no | Deadline rows `finance-desk.tsx:1702-1720`; penalty posted by engine, no preview |
| Pollution rider tied to standing | no | no | no | Rider sits in the manure desk; no regulator link. `finance-plan.ts:634-636` publishes capital calls, not rider basis |
| Resolved violation not double-counted | no | no | no | Counterparty rows dedupe by id `counterparty-plan.ts:251-265`; no resolvable item exists |
| In-dialog receipt for a filing or response | partial | partial | no | Generic receipt stage `action-dialog.tsx:969-1129` with `Do another` `:1129`; no standing delta line |
| Regulator presented with no persona | yes | yes | n/a | Generic counterparty rendering `counterparty-panel.tsx:152-186` |
| AI compliance job view | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool still shown `:332`; no standing/violation payload |
| Empty state "No compliance items. Keep an eye on the calendar." | no | no | no | Search-miss empty notes, e.g. `counterparty-panel.tsx:452` |

## Gaps

- The regulator is only a standing row. The engine-shaped `violations` field is read as a number and surfaced as a single line (`counterparty-plan.ts:118`, `:566-569`); there is no violation object, so no cause, severity, fine or fix can be shown.
- There is no trusted threshold. `bandFor` returns `ally / friendly / neutral / strained` (`counterparty-plan.ts:463-467`) and the gauge has no marker for the standing that would unlock better terms.
- Filings have no deal preview. The shared dialog has a `The deal` section (`action-dialog.tsx:753`) and a generic dry-run preview (`:506-555`), but no filing cost, standing delta, fine avoided or due day is injected.
- Inspections are an audit status card (`programs-desk.tsx:273-306`), not a pass/gap/not-applicable checklist with a readiness percentage.
- Standing is not connected to money. No screen shows how the band moves input prices, processor terms or a pollution rider; the only rider data is in the manure desk.
- The calendar is a nearest-deadline chip (`GameScreen.tsx:280-281`, `:868-884`) plus per-desk lists; no row combines an act-by day, a countdown and an action.
- A resolved filing produces the generic tool receipt (`action-dialog.tsx:969-1129`), whose lines come from settled details only; no posted standing delta appears beside it.
- The AI trace humanizes tool names (`decision-trace-panel.tsx:48-49`, `:149`) but leaks the raw tool on `:332` and carries no filing or standing payload.

## Proposed UX

- **Regulator card** in Neighbours or Certification: `State Agriculture Office · regulator`, `Standing 71 - friendly`, `Trusted at 85` with a threshold marker, `Open items 2 filings · 1 violation`, a one-line "what standing changes" sentence, and buttons `Compliance center`, `Standing`, `Insurance`.
- **Compliance center** with three tabs. `Filings`: kind, period, due day, status, cost, `File`. `Inspections`: date, readiness, gaps, `Prepare`. `Violations`: kind, severity word, day, fine, fix, `Pay / Fix / Dispute`. Each row has a status word, a countdown and one action.
- **Filing dialog** reuses the shared preview + receipt shell: filing and period pickers, `Cost $250`, `Standing +2 on time`, `Late penalty $50 after day 120`, `Fine avoided $500`, due day, then `File`. Every figure is labelled estimate where the engine has not settled it.
- **Violation card**: `Manure runoff · severe · day 118`, `Fine $75`, `Fix: repair the lagoon berm (2 rounds)`, with `Pay`, `Fix` (states what it does before charging) and `Dispute` (keeps the item open, never double-counts).
- **Inspection checklist**: categories with `pass / gap / not applicable`, a readiness percentage, and each gap linking to its closing action; preparing is free.
- **Standing panel**: number, band, trusted threshold, a cause timeline with signed deltas, and a sentence `At this standing: input prices +2%, processor terms -1, pollution rider $X premium` — or "not published" for any leg the server omits.
- **Compliance calendar**: one list of filings, inspections and audits with `due in 12 days` / `3 days late`, text plus colour, and an `Act` button per row.
- **Insurance link**: `Pollution rider $2,500 cover · premium $250 · basis standing 71` opens the existing rider action; if the basis is not published, the row says so rather than inventing one.
- **In-dialog receipt**: the filed report or resolved violation stays on screen with `Posted: standing +2`, `Calendar cleared` and `File another` / `Done`; the regulator card updates in place.
- **Empty state**: `No compliance items. Keep an eye on the calendar.`
- **Manual**: keep every tool form, but render the same preview block and a violation table from the published records.
- **AI cockpit**: a compliance job strip per turn — filing or violation, standing delta, fine avoided or paid, rider effect — each line linked to the settled tool result, with no raw tool id.

## Data and server needs

- Project the full regulator view (score, band, filings, open violations, next enabling tool) into a typed slice; the client currently maps only the score (`counterparty-plan.ts:186-191`).
- Project a bounded violation list (kind, day, field or herd, severity, fine, fix) instead of a count (`counterparty-plan.ts:246`).
- Project filing requirements with due days, penalty caps and last-filed day, plus the standing effect on prices, terms and rider premium; where absent, publish "not published" rather than a zero.
- Carry a per-counterparty standing event feed: the latest cause is not a history (`counterparty-plan.ts:362-424`).
- Reuse the existing filing/standing tools and `/preview`; a read route for the violation and filing list avoids a tool round per refresh.
- Redaction: regulator data is public counterparty state, but any dispute evidence or inspector notes should stay behind a detail disclosure; never place a compliance score on a shared leaderboard view.

## Accessibility

- Standing is number + band + threshold (`71 - friendly - trusted at 85`), never a bare gauge.
- Severity is in the accessible name (`severe`), paired with the fine and fix, not only red.
- The calendar has a list view and a keyboard path; rows are reachable in due-day order.
- Money and days use one formatter (`$`, `day 120`, `12 d left`).
- Reduced motion disables the readiness-ring animation; the percentage text remains.
- Long regulator text is summarized first, with the full text in an expander.
- Tabs, checklist and violation card are keyboard-complete, stack at 360 px with no horizontal overflow, and `File`, `Prepare`, `Respond` keep 44 px targets.
- Axe is clean of serious/critical violations in the violation card; names match visible content ("Manure runoff, severe, fine $75").

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has obligations beyond production and that prices can depend on standing.
- **Likely misconception:** compliance is a fine paid after the fact. The calendar must show deadlines before they pass and the standing panel must show the rider premium moving with standing.
- **First success:** file one report on time, watch the calendar row clear and the standing delta post, then open the inspection checklist and see readiness.
- **Teaching order:** standing and the trusted threshold, filing on time, preparing for inspection, responding to a violation, then the pollution rider.
- **Safe practice:** the checklist and violation card are readable before any penalty; preparing shows gaps without charging.

## Usability risks

- **Missing a deadline in a busy season** - prevention: the calendar carries filings and inspections with countdowns and an act-by date; recovery: `File now` accepts a late filing and shows the posted penalty.
- **Not connecting standing to money** - prevention: the standing panel shows price, terms and rider effects beside the band; recovery: the history lists what recovery would restore.
- **Responding to a violation without the facts** - prevention: the card names cause, severity, fine and fix first; recovery: `Dispute` keeps the item open and never double-counts.
- **A late-filing penalty applied invisibly** - prevention: the preview shows the penalty before confirm and the calendar row keeps its overdue state; recovery: the posted penalty appears on the standing panel with its cause.
- **A disabled `File` with an invisible reason** - prevention: the row says why it is blocked (`Already filed for this period`, `Permit missing`) on the button face; recovery: the reason links to the enabling action.

## Emotional experience and pacing

- **Before:** a little anxiety - inspections are stressful.
- **During:** order and control, helped by a clear checklist.
- **After:** relief and trust when standing holds; resolve when a violation is fixed.
- **Peak and ending:** the readiness score going green is the peak; the rider premium dropping after recovery is the ending. Remove fear-mongering - no siren red, no vague "compliance failed" toast.

## Juice and feedback moments

- **Filing accepted** (level 2): the calendar row clears with a check and the standing delta ticks; reduced motion: instant row update; sound: none.
- **Violation posted** (level 1): the card stays pinned with severity word, fine and fix; reduced motion: same; sound: one low chime, opt-in.
- **Inspection readiness** (level 1): the percentage updates as items are checked; reduced motion: text only; sound: none.

## Open questions

- Does a standing-driven rider premium change behaviour, or is it only felt at renewal?
- Are students ready to read a severity scale, or does it need a worked example first?
- Should inspections be scheduled by the player or arrive as surprise events?

## Acceptance criteria

- [ ] A student can see standing, file a report and understand the cost without reading JSON or a tool name.
- [ ] A violation names cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider, or each leg says "not published".
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is a working counterparty with no persona.
- [ ] No raw tool name, JSON or filing id appears; filings are named by kind and period.
- [ ] Filing cost, standing delta, penalty and due date are previewed before filing, and each posted penalty traces to a cause.
- [ ] A filing or response ends in an in-dialog receipt and the card updates in place.
- [ ] Missing data reads "not published", never a zero premium.
- [ ] Every figure is bounded, unit-labelled and defaulted where safe; estimates are labelled.
- [ ] At 360 px the center stacks without horizontal overflow, axe is clean, and a test names the late-filing penalty.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules; the UX presents them.
- The regulator is a reputation key with no named person in the catalog; no home-life or social dimension is simulated.
- Violation objects, filing requirements and a rider basis must be published by the server before the card can show them; until then the UI says "not published" rather than estimating them.
