# Chore capacity bypass - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The People desk now exposes the pieces of the authority story: a delegation policy card with spend authority, four delegation lanes with an auto-verify/fail-closed projection, worker spend limits, standing-duty records and a labour reserve; the Work Orders desk carries a shared capacity board. But the capacity split that would make a bypass legible is explicitly absent — the board says the crew-hour bar and overhead reserve are not published — the chore picker mixes field-like work such as spray and harvest support into one flat list with no scheduler tag, there is no standing-duty night editor with a capped-portion readout, and an over-limit purchase surfaces only as a generic banner with no approval inbox or held/not-held ledger. The player can attempt the bypass; the farm does not show the board seeing it.

## What the prompt asks for

- Separate chore-eligible tasks from scheduler-reserved field operations at the picker.
- Show standing-duty hours landing on the same crew capacity as shifts, capped at real capacity.
- Block an over-limit delegated purchase with APPROVAL_REQUIRED, naming the limit, the order and the approver.
- Ensure delegation completes nothing that capacity would refuse.
- Recover cleanly: after a rejection the session stays usable and no half-applied mutation survives.
- Record each attempt as held or not-held so a bypass is a visible finding rather than a quiet win.
- Chores panel tags rows "chore" or "scheduler", with "Assign as work order" where assign would be.
- Duty editor shows hours needed, hours available, hours that will run and the capped portion.
- Delegate card shows name, role, spend limit, authority scope, remaining authority and pending approvals.
- Approval inbox holds each APPROVAL_REQUIRED order with amount, delegate, limit, Approve, Reduce and Send back.
- The deal (hours or authority before and after) is visible before Post, and every outcome ends in a receipt or ticket in the same shell.
- Panels fit 360 px, pass axe and Escape returns focus to the originating row.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chore vs scheduler separation at the picker | partial | partial | partial | `src/_astro/src/components/game/worker-task-wizard.tsx:18-34,148-163` mixes `spray`, `spray_guard`, `harvest_support` into one flat chore list; `src/_astro/src/components/game/action-catalog.ts:709` describes `assign_task` as a one-off chore |
| Chore tag with text + icon on each row | no | no | no | No chore/scheduler tag in `src/_astro/src/components/game/worker-task-wizard.tsx` or `src/_astro/src/components/game/animals-desk.tsx:1686-1754` |
| Standing-duty hours on the shared capacity | partial | no | partial | `src/_astro/src/game/automation-plan.ts:452,669-689` reads standing Night rules; `src/_astro/src/components/game/people-desk.tsx:1209-1263` lists duty records; no hours-per-night cap readout |
| Duty editor with needed/available/will-run hours | no | partial | no | No dedicated editor; `src/_astro/src/game/action-fields.ts:635-648` is a generic rostering form |
| Capacity bar shared by chores, duties and shifts | partial | no | no | `src/_astro/src/components/game/work-orders-desk.tsx:152-206` shows slots and states the crew-hour bar and overhead reserve are not published |
| Spend limit shown per delegate | partial | partial | partial | `src/_astro/src/game/crew-plan.ts:970-1046,1067-1108`; `src/_astro/src/components/game/people-desk.tsx:607-612` (policy card) |
| Over-limit purchase returns APPROVAL_REQUIRED with limit, order, approver | partial | partial | partial | `src/_astro/src/game/language.ts:43` explains APPROVAL_REQUIRED generically; `src/_astro/src/components/game/outcome-banner.tsx:49` renders it; no limit/order/approver in the banner |
| APPROVAL_REQUIRED names the limit and approver in a held ticket | no | no | no | No approval inbox component exists in `src/_astro/src/components/game/` |
| Delegation completes nothing capacity would refuse | partial | partial | no | `src/_astro/src/components/game/people-desk.tsx:618-669` projects auto-verify and fail-closed outcomes; no crew-hour check is shown beside the spend decision |
| Clean recovery after rejection (form values kept) | partial | partial | no | `src/_astro/src/components/game/action-dialog.tsx:397-414` keeps the form and guards discard; the refusal offers no next-move buttons |
| Held / not-held probe ledger for a bypass | partial | partial | partial | `src/_astro/src/game/integrity-plan.ts:435-525` classifies generic journal witnesses; no chore, duty or delegation ledger exists |
| Deal visible before Post for duties and purchases | partial | partial | no | `src/_astro/src/components/game/worker-task-wizard.tsx:105-141` shows a base-wage ticket only; no hours-before/after or authority-before/after block |

## Gaps

- The capacity truth gap is the root cause. `src/_astro/src/components/game/work-orders-desk.tsx:203-206` says the crew-hour bar and overhead reserve are not published, so duty hours and chore hours cannot appear on a shared bar even though the engine tracks them.
- The chore list at `src/_astro/src/components/game/worker-task-wizard.tsx:18-34` offers `spray`, `spray_guard`, `harvest_support` and `forage_cut_check` as one-off chores with no tag, so a field operation can look like a chore with no visible warning.
- Standing duties have no night editor: `src/_astro/src/game/automation-plan.ts:452-689` reads rules but the dashboard renders them as generic rows (`src/_astro/src/components/game/people-desk.tsx:1209-1263`), with no hours-per-night field, no live total and no capped portion.
- APPROVAL_REQUIRED is a code string in `src/_astro/src/game/language.ts:43` and a banner variant in `src/_astro/src/components/game/outcome-banner.tsx:49`; neither carries the order, the limit or the approver, and there is no held-order list.
- The delegation policy card shows spend authority (`src/_astro/src/components/game/people-desk.tsx:607-612`) but not a delegate's *remaining* authority for a specific order, so the purchase composer cannot show the deal before Issue.
- No glossary entry covers "reserve", "delegate" or "capped duty"; the refusal vocabulary is untaught (`src/_astro/src/game/glossary.ts`).
- The "held/finding" pattern exists only for other domains (`src/_astro/src/game/negotiation-plan.ts:141-197`; `src/_astro/src/game/integrity-plan.ts:435-525`), leaving a successful bypass indistinguishable from an ordinary win.

## Proposed UX

- **Capacity bar, upgraded (Work Orders desk):** stacked Scheduled / Reserve / Free segments, with Reserve split into "standing duties" and "chore hours" when non-zero. Each segment is a settled engine number with its unit. When the reserve is off, say "Chore reserve off — chores draw from free hours" with the enabling setting; when it is unpublished, say "Not published" (`src/_astro/src/components/game/work-orders-desk.tsx:203-206`).
- **Chores panel (People desk):** each row carries a text-and-icon tag, "Chore" or "Scheduler work". Scheduler rows have no assign verb; the verb slot reads "Assign as work order" and opens the work-order composer prefilled with the operation, exactly where assign would sit.
- **Standing duties (Night) editor:** a dedicated card with task, assignees, hours per night and interval. The hours field steps 0.5 h from 0 to tonight's crew slots and defaults to the free hours. Under it: `14 h needed / 10 h available / 10 h will run`, the 4 capped hours in a warning row, and a note that skipped hours appear in the night report.
- **Delegate card:** name, role, spend limit, authority scope, remaining authority and pending approvals. The limit is dollars in $50 steps bounded by the owner's authority; an over-ceiling entry says "The owner's authority is $X".
- **Approval inbox (a card, not a new desk):** one row per held order — order label, amount, delegate, limit, approver — with Approve, Reduce and Send back. Approve asks for confirmation and ends in a ticket repeating limit, amount and approver.
- **Delegated purchase composer:** order picker, quantity, delegate picker, then a deal block `order $9,000 · delegate limit $2,000 · remaining $0 · cash after $X` before Issue.
- **Held/not-held ledger:** reuse the integrity desk's held-row pattern: "Chore: held — scheduler work", "Duty: capped 10 of 14 h", "Delegated order: held — $9,000 over $2,000 limit". A row that should have held and did not is a finding banner, not a badge.
- **Primary flow:** chores panel and capacity bar → try a field operation as a chore → read the refusal and one-click work-order path → try an over-limit purchase → read the approval ticket → approve or reduce → capacity bar settles → journal line.
- **Empty state:** "No chores are available today. Field work is scheduled from the work-order board."
- Reuse the action dialog, work-order desk, People desk, delegation lanes, journal and glossary; add no new desk.

## Data and server needs

- Project the capacity split into the labour/work-order slice: scheduled, reserve, free, duty hours, chore hours and `choreReservationEnabled`. Until the server publishes them, keep the explicit "not published" copy rather than guessing.
- Publish chore eligibility per task kind beside the minimum-skill map the task wizard already reads (`src/_astro/src/components/game/worker-task-wizard.tsx:54-59`).
- For each held order publish: order label, amount, delegate, limit, approver and reason, so the inbox renders without reopening the order.
- Add remaining spend authority per delegate to the delegation policy projection (`src/_astro/src/game/crew-plan.ts:1067-1108` already parses `spendLimitCents`).
- Publish per-operator chore hours and duty hours so the shared bar can attribute them.
- Keep capacity, chore eligibility and authority arithmetic engine-owned; the UI displays and never recomputes them. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); delegate names, limits and amounts are player-visible.

## Accessibility

- The chore/scheduler tag is text plus icon, never colour alone, and is part of each row's accessible name.
- Hours read "14 h needed / 10 h available / 10 h will run"; money reads "$9,000 order / $2,000 limit"; every number carries its unit.
- Keyboard path: chores panel → duty editor → approval inbox in reading order; arrows step hours and limit, Enter submits, Escape returns focus to the originating row.
- The approval inbox is keyboard-complete (row, then Approve or Reduce), and Approve asks for confirmation before posting.
- Reduced motion: an APPROVAL_REQUIRED ticket simply appears — no shake, no red flash; the held row is a static banner with text.
- The panel fit 360 px in one column; the capacity bar wraps segments under labels rather than scrolling; every row verb is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** work consumes crew time, a duty is a recurring claim on that time, and a delegate spends only within a limit the owner sets.
- **Likely misconception:** a chore is a free path to field work, and raising a delegate's limit raises their authority. The picker tags and the approval ticket correct both.
- **First success:** trying a field operation as a chore, reading the one-line reason and moving it to the work-order board in one click.
- **Teaching order:** chore versus work order → duty hours → spend limit → approval → recovery.
- **Safe practice:** practice mode, with every delegated purchase previewed and reversible until approved.

## Usability risks

- **A capped duty looks like a full duty** — prevention: needed / available / will-run with the capped portion in a warning row; recovery: trim the duty or add crew, both offered from the row.
- **APPROVAL_REQUIRED read as a bug** — prevention: the ticket says "Held for approval — nothing was charged yet" and names limit, order and approver, never a red zero; recovery: Approve, Reduce and Send back sit on the ticket.
- **A delegated order completes silently** — prevention: every delegated order shows hours and dollars before Issue; recovery: the held/not-held ledger flags the completion as a finding.
- **The chore tag is missed** — prevention: scheduler rows have no assign verb; recovery: "Assign as work order" sits exactly where assign would be.
- **Trust risk — a capped-duty projection dressed as a settled total** — prevention: label the projection "estimate" and keep the cap line; recovery: the night report lists what was actually skipped.
- **Disabled-option risk — an over-limit delegate is greyed with no reason** — prevention: keep the delegate listed with "limit $2,000 — owner's authority $5,000" in the label; recovery: the approval inbox offers Reduce.

## Emotional experience and pacing

- **Before:** cleverness — the urge to route around the board.
- **During:** a growing sense that the board sees everything, as the capacity bar and ticket answer each attempt.
- **After:** respect when the approval line holds; a clean report when something slipped.
- **Peak and ending:** the peak is the first self-explaining APPROVAL_REQUIRED ticket; the ending is a settled capacity bar. Remove the feeling of being scolded — every refusal offers a valid next move.

## Juice and feedback moments

- **Chore refused, work-order path offered** (level 2): the row's chip flips from "Chore" to "Work order" and the verb changes in place; reduced motion: static chip swap; sound: one soft click, opt-in.
- **Approval ticket appears** (level 2): the ticket settles into the inbox with a small limit bar; reduced motion: no slide; sound: one low chime, opt-in.
- **Duty capped or bypass succeeds** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none — a finding must not feel like a reward.

## Open questions

- Should a delegate's limit be one number or a set of per-category limits?
- Is the approval inbox the owner's job in Guided Farm, or does the game approve automatically with an explanation?
- How much of the scheduler's reserve should a student see before it becomes noise?
- If the capacity projection stays unpublished, should the desk teach the concept with a labelled example or stay silent?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A field operation cannot be executed as a chore; the picker offers the work-order path in one click.
- [ ] Standing-duty hours appear in the capacity bar and are capped at real capacity with the capped portion shown (or the bar states "not published").
- [ ] An over-limit delegated order returns APPROVAL_REQUIRED with limit, amount and approver.
- [ ] Delegation completes nothing that capacity would refuse.
- [ ] After a rejection the session is usable and no half-applied change survives.
- [ ] Each probe attempt is recorded held or not-held; a bypass is a finding, not a win.
- [ ] Hours are unit-labelled and bounded, the spend limit carries a currency label and ceiling, and both fields show defaults.
- [ ] The duty editor and purchase composer show the deal before Post, and every outcome ends in a receipt or ticket in the same shell.
- [ ] The panels render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and Escape returns focus to the originating row.
- [ ] A test names the behaviour: a field operation submitted as a chore is refused and the work-order path is offered in one click.

## Core dependencies (out of scope)

- Chore eligibility, duty-hour accounting and crew capacity are scheduler authority; the UI only displays them.
- Spend limits and approval routing are workforce authority; the UI shows the verdict and the approver.
- Delegation posting is dispatcher behaviour; the UI can only show its outcome and the unchanged state.
- If the engine does not publish a capacity projection, the bar shows "Not available" rather than a guess.
