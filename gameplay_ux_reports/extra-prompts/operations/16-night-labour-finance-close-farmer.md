# Night labour and finance close - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine really runs a fixed Night order with delegation before payroll, fails unreviewed critical work closed and settles pay once, and the dashboard has a critical-review alert plus the `verify_task` and `pay_payroll` tools, but there is no Night Close panel, ordered checklist, delegation inbox with critical badges, payroll preview or posted ledger.

## What the prompt asks for

- A Night Close panel with a fixed checklist: Delegation review, Worker performance, Finance close, Payroll.
- The night-close steps and their sequence shown, not discovered.
- Unreviewed critical delegation blocks payroll and scoring instead of silently changing them.
- Payroll consumes reviewed delegation outputs and settles once per night.
- The fixed order is displayed as fixed; swapping passes cannot change the result.
- A delegation inbox with critical badges, the delegating worker, the task and Review/Reviewed states.
- A payroll preview labelled estimate, with its inputs, until the ledger posts.
- A final ledger with the reviewed input, the amount and the reason for each score change.
- Fail-closed copy: "Nothing was settled. 2 critical delegations are unreviewed."
- The student learns that delegation still needs review.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ordered Night Close checklist | no | no | no | No Night Close component exists; the order lives only in engine code (`labor-system.ts:532-560,660-662`, `finance/README.md`) |
| Fixed order displayed as fixed | no | no | no | No UI states the order; `runNightDomainPasses` runs delegation, reliability, performance, incidents, finance (`labor-system.ts:532-560`) |
| Fail closed on unreviewed critical work | yes (engine) | yes (engine) | yes (engine) | `advanceDelegationNight` marks unreviewed critical tasks failed (`delegation.ts:429-482`), and payroll runs after it (`labor-system.ts:660-662,977-1000`) |
| Critical review inbox with badges | partial | partial | partial | A `crew:review_backlog` alert says "N critical delegated task(s) unreviewed; call get_task_queue and verify_task" (`observe-views.ts:4336-4347`); the task queue records are generic (`crew-plan.ts:276-300`) |
| Review action | partial | partial | partial | `verify_task` (`registry/delegation.ts:69-110`) is a specialist tool; no inbox UI groups the items |
| Payroll preview labelled estimate | partial | no | no | The People desk shows hourly rates only, explicitly "hours and weekly cost are not projected" (`people-desk.tsx:371-430`, `crew-plan.ts:577-590`); the payroll deadline alert carries the amount (`observe-alerts.ts:837-844`) |
| Payroll settles once, after review | yes (engine) | yes (engine) | yes (engine) | `settleWorkerPay` accrues into `wagesPayable` (`labor-system.ts:977-1000`); `pay_payroll` settles the bill plus comp premium (`labor-payroll.ts:19-230`) |
| Posted ledger with per-line reason | partial | partial | partial | The finance ledger and journal exist, but no Night ledger groups reviewed input, amount and score reason; `DayResultObservation` has postings and notices (`observe.ts:2864-2876`) and is unused by the client |
| Fail-closed banner | no | no | no | Only the medium-severity backlog alert exists; no block banner naming what is blocked |
| Blocked state per step | no | no | no | No step model is projected to the UI |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- There is no Night Close panel or ordered checklist. The sequence exists only in the engine (`labor-system.ts:532-560` for the domain passes, `:660-662` for delegation-before-payroll, and `finance/README.md` for the finance subsystem order).
- The critical-review block is visible only as a generic alert (`observe-views.ts:4336-4347`) and a generic task queue (`crew-plan.ts:276-300`); no inbox shows the delegating worker, the task, the critical badge or Review/Reviewed state together.
- `criticalUnreviewed` is computed and published (`observe-views.ts:3926-3932,4228`) but only used for the alert and the supervisor review score.
- The payroll preview does not exist; the People desk deliberately omits hours and cost (`people-desk.tsx:371-430`), so an estimate cannot be compared with the settlement.
- `pay_payroll` reports `paidCents`, `premiumCents`, `remainingPayableCents` and `reviewWithheldCents` (`labor-payroll.ts:212-221`), but the result is a raw tool envelope and no ledger view groups it by reviewed input.
- The block is not explained: no UI says "Payroll is waiting on 2 critical reviews", and no step row shows waiting/blocked/done.
- The fixed order is not communicated, so a player cannot know that finance cannot be moved before labour.
- `yesterday` already carries postings, notices and completed/failed orders (`observe.ts:2864-2876`) but no dashboard surface reads it, so the night's settlement story is unavailable.

## Proposed UX

- **Night Close panel (opened from the Day Clock at Night):** four rows with a state icon and text - "Delegation review - 2 critical items", "Worker performance - waiting", "Finance close - waiting", "Payroll - waiting" - plus the note "The night close runs in this order: labour, performance, finance. It cannot be reordered."
- **Delegation inbox:** one row per critical item with a critical badge (word plus shape), the delegating worker, the task, hours and pay at stake, and Review / Reviewed by you. Approve or reject with a note.
- **Blocked banner:** "Payroll is waiting on 2 critical reviews. Review them to close the night." with a jump to the first item; the close button is disabled with the reason, not hidden.
- **Payroll preview:** estimated lines per worker with an "estimate" tag, the inputs they depend on ("3 h x $18/h reviewed work"), and the comp premium as its own line, marked estimate until settled.
- **Posted ledger:** after close, settled lines with the reviewed input id, the amount and, for score, the reason ("critical harvest reviewed ok: +4"). Estimates and settlements are visually distinct.
- **Fail-closed receipt:** "Nothing was settled. 2 critical delegations are unreviewed." and the night stays open with its state intact.
- **Order row detail:** clicking a waiting step says what it waits for and the next valid action.
- **Empty state:** "Nothing to close tonight. The ledger is already settled."
- Primary flow: open the panel -> read the checklist -> review each critical item -> watch the block clear -> read the payroll estimate -> close -> read the posted ledger.

## Data and server needs

- Publish a `NightCloseView` in `TurnContext`: ordered steps `[delegation_review, worker_performance, finance_close, payroll]`, each with `state: waiting | active | blocked | done`, `blockedBy` counts and a `nextAction` tool.
- Expose the critical backlog from `criticalUnreviewed` (`observe-views.ts:3926-3932`) with task id, kind, worker, manager, hours, pay at stake and `reviewState`.
- Expose a payroll preview from the labour settlement inputs (`labor-system.ts:977-1032`): per worker `payAccruedCents`, `withheldPayCents`, estimated comp premium and the total, clearly flagged as an estimate until `pay_payroll` posts.
- Expose the posted settlement from the `pay_payroll` result fields (`labor-payroll.ts:212-221`) and the finance ledger lines, with the review id that cleared each hold.
- Surface the fixed pass order and the fail-closed state as engine metadata, not UI copy that could drift from `advanceDelegationNight` (`delegation.ts:429-482`) and `runNightDomainPasses` (`labor-system.ts:532-560`).
- Type the `yesterday` block (`observe.ts:2864-2876`) for the recap instead of leaving it unused.

## Accessibility

- Step states are icon plus text ("waiting", "blocked", "done"), never colour alone.
- Critical badges are words plus a shape; the inbox is keyboard-navigable with each row announcing worker, task and pay.
- Money uses tabular figures with a currency unit, and estimates carry a visible label.
- The checklist is a real list with headings, not a canvas.
- Reduced motion: rows check off instantly; the ledger appears without rolling numbers.
- Sound is opt-in: a soft check on review and a quiet ledger stamp on close.

## Player mental model and learnability

- **Prerequisites:** the student knows delegated work still belongs to the farm.
- **Likely misconception:** "Delegation means I don't have to look at it." The critical badge and the fail-closed banner correct it.
- **First success:** reviewing one critical item and seeing payroll unblock.
- **Teaching order:** checklist order -> critical badge -> review -> unblock -> payroll preview -> settled ledger.
- **Safe practice:** Practice mode; rejecting a delegation is reversible before the close.

## Usability risks

- **Unreviewed critical work settles silently** - prevention: the step blocks and the banner names the count (`delegation.ts:471-482`); recovery: the reviews are one click away.
- **The pass order is reorderable in the UI** - prevention: the checklist is read-only and states the fixed order; recovery: a reorder attempt explains why it cannot move.
- **Payroll consumes unreviewed output** - prevention: the preview marks its inputs and the ledger names the review; recovery: a line can be traced back to its delegation.
- **Trust risk - an estimate is read as settled** - prevention: distinct styling and wording until the ledger posts; recovery: the ledger shows the final value with the reason.

## Emotional experience and pacing

- **Before:** winding down with a small to-do list.
- **During:** responsible review - short, focused, meaningful.
- **After:** closure when the ledger posts cleanly; alertness when the night asks for a review.
- **Peak and ending:** the peak is clearing the last critical review; the ending is the settled ledger. Remove the fear of an unseen deduction.

## Juice and feedback moments

- **Review cleared** (level 1): the critical badge retires and the next step unlocks; reduced motion: instant state change; sound: one soft check, opt-in.
- **Payroll settles** (level 2): the preview lines become posted lines and the total stops on the settled value; reduced motion: final lines; sound: a short cash-register chime, opt-in.
- **Night closed** (level 2): the checklist seals and the ledger folds into the receipt; reduced motion: static seal; sound: a quiet closing bell, opt-in.

## Open questions

- Who should review critical delegation when the player is absent - an owner, a manager, or nobody?
- Should the score reason be shown per line or only in a night summary?
- How much payroll detail helps a student learn without becoming an accounting lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The night close displays and follows its fixed order: delegation, performance, finance, payroll.
- [ ] Unreviewed critical delegation blocks payroll and scoring rather than changing them.
- [ ] Payroll consumes reviewed delegation outputs and settles once per night.
- [ ] Reordering the pass order cannot change the result, and the UI does not offer a reorder.
- [ ] Estimates are labelled until the ledger posts, and every score change has a reason.

## Core dependencies (out of scope)

- The engine owns the night pass order, delegation review state and finance settlement (`labor-system.ts`, `delegation.ts`, `finance/`); the UI displays them and never runs a pass.
- Payroll computation and score changes are engine authority (`labour-management.ts`, `scoring.ts`); the ledger reports them.
- Owner work capacity determines what can be reviewed; the inbox reflects the engine's state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - There is no Night Close panel or ordered checklist. The sequence exists only in the engine (`labor-system.ts:532-560` for the domain passes, `:660-662` for delegation-before-payroll, and `finance/README.md` for the finance subsystem order).
  - The critical-review block is visible only as a generic alert (`observe-views.ts:4336-4347`) and a generic task queue (`crew-plan.ts:276-300`); no inbox shows the delegating worker, the task, the critical badge or Review/Reviewed state together.
  - `criticalUnreviewed` is computed and published (`observe-views.ts:3926-3932,4228`) but only used for the alert and the supervisor review score.
  - The payroll preview does not exist; the People desk deliberately omits hours and cost (`people-desk.tsx:371-430`), so an estimate cannot be compared with the settlement.
  - `pay_payroll` reports `paidCents`, `premiumCents`, `remainingPayableCents` and `reviewWithheldCents` (`labor-payroll.ts:212-221`), but the result is a raw tool envelope and no ledger view groups it by reviewed input.
  - The block is not explained: no UI says "Payroll is waiting on 2 critical reviews", and no step row shows waiting/blocked/done.
  - The fixed order is not communicated, so a player cannot know that finance cannot be moved before labour.
  - `yesterday` already carries postings, notices and completed/failed orders (`observe.ts:2864-2876`) but no dashboard surface reads it, so the night's settlement story is unavailable.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
