# Gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-06-gate.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the most fully rendered boundary asset in the batch. `GateAccessCard` publishes a gate's condition gauge, due day, days-until/overdue, last inspected, failed/passable state, the field or yard it serves, an access list with per-entry state (`open`/`locked`/`blocked`) and reason, lock installation state, and the perimeter's theft exposure, deterrence and gate uplift (`src/_astro/src/components/game/security-desk.tsx:592-756`). This delivers the prompt's central teaching point - separating the physical latch from the access list - far better than the other infrastructure assets. What remains missing: the 140-day clock is not named, there is no repair action on the card, lock/unlock is explicitly "not modelled yet" (`security-desk.tsx:749-752`), no theft receipt breaks out the gate's contribution, no storm/NAV line, and no AI `Boundary watchlist`.

## What the prompt asks for

- Gate condition, 140-day inspection clock and failed state in one card.
- Concrete access and security consequences: blocked field access and higher theft exposure.
- Repair through a construct work order and verify access returns.
- Teach "looks fine" versus "actually secure".
- NAV and storm damage honest and single-posted.
- Guided Farm: `Livestock and security` group with gate rows, failed-gate banner, security warnings linking here.
- Manual: `More tools -> Infrastructure` with inspect/repair/construct and field/pasture/yard access service panel.
- AI cockpit: `Boundary watchlist` with condition, due day, exposure and model calls.
- Access list with `open`/`locked`/`blocked` and reason; theft warning with `Gate contributed +X%` and `Fix gate`.
- Lock/unlock as one confirm naming the target state, reversible from the same card.
- Failure copy: gate failed/access blocked, animals out, no cash, overdue, pledged.
- Accessibility: states as words+icons, accessible list, keyboard path, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate card with condition / due / failed | yes | partial | no | `security-desk.tsx:645-671`, `:672-685` |
| 140-day inspection clock named | no | no | no | `daysUntilDue` only `security-desk.tsx:623`, `:638-643` |
| Access list with state + reason | yes | partial | no | `security-desk.tsx:686-724` |
| Lock installation state | partial | partial | no | `security-desk.tsx:725-730` |
| Lock / unlock action | no | no | no | "not modelled yet" `security-desk.tsx:749-752` |
| Theft exposure + gate contribution | yes | partial | no | `security-desk.tsx:736-748` |
| Theft receipt with factor breakdown | no | partial | no | inbox theft notes `security-desk.tsx:776-778`, `:1001-1007` |
| Repair action / work order | no | partial | no | no action on card; `action-summary.ts:466-483` |
| Failed-gate banner | no | no | no | no gate banner in component |
| NAV / storm line | no | no | no | no gate value projection |
| Empty state | yes | partial | no | `security-desk.tsx:613-616` |
| AI boundary watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No repair on the card.** `GateAccessCard` takes only `infrastructure` and renders read-only data (`security-desk.tsx:592-609`); unlike the emergency panel it has no `actions`/`onOpenAction`, so a failed gate offers no next action from where it is visible.
- **Lock/unlock is absent by design.** The card states "Per-gate latches and a worker or machine allow-list are not modelled yet" (`security-desk.tsx:749-752`); the prompt's reversible one-confirm lock control cannot be built from current state.
- **No gate-specific banner.** A failed gate appears as a `failed` badge on the row (`security-desk.tsx:649-657`) but not as a pinned banner on the affected field/yard with a repair path.
- **No theft receipt breakdown.** Aggregate exposure, deterrence and `gate contributed +X%` are shown (`security-desk.tsx:736-748`), and inbox theft notes are listed (`security-desk.tsx:1001-1007`), but no receipt attributes a specific loss to the gate's factor.
- **No 140-day wording.** `inspection` prints `N days until inspection` / `overdue N days` (`security-desk.tsx:638-643`) without naming the inspection period or an absolute due date.
- **No NAV/storm line or AI panel.** No gate value projection; the cockpit is a log stream (`log-panel.tsx:239`, `AIScreen.tsx:432`).

## Proposed UX

- **Gate card** stays in the Security desk (`office-dialog.tsx:281`) and adds a status sentence naming the 140-day clock ("Inspect in 2 days · due day 142"), a `Repair gate` button and a `security unknown` state when exposure is unpublished.
- **Access list** keeps its real list with state word + reason (`security-desk.tsx:686-724`) and gains a `Why blocked?` expander and a `Fix gate` action on blocked rows; `locked` and `blocked` stay distinct words with reasons.
- **Failed-gate banner** pins on the affected field/yard, names the gate and its served entry, and offers `Repair gate`, `Check another route` and `Investigate theft`.
- **Repair sheet** reuses the action dialog (`action-dialog.tsx:471-505`): cost, crew, machine, days, condition after and the access entries that will return to `open`; confirm restates `Repair gate <id>`.
- **Lock/unlock** is designed as one confirm naming the site (`Lock yard gate`) that lists what it opens/closes - but only once the engine models latches; until then the card says `Latches not modelled` instead of a dead control (`security-desk.tsx:749-752`).
- **Theft receipt** stays open with the gate's `+X%` contribution highlighted inside the full deterrence breakdown, and links to the gate card.
- **Receipts** for inspection, failure, storm, repair and NAV each stay on screen until dismissed; **Guided / Manual / AI** get the same card/actions split as other infrastructure, with a level 0-1 AI `Boundary watchlist`.

## Data and server needs

- Publish a gate repair action with a quote (cost, crew, machine, days, condition after, access entries restored) and make it available on the gate card.
- Publish a structured theft receipt with a per-factor breakdown including the gate's contribution; the aggregate factors exist (`security-desk.tsx:601-603`) but not the per-event attribution.
- Publish the inspection period and absolute due day; the slice currently carries only relative `daysUntilDue`/`overdueDays` (`security-desk.tsx:623-624`).
- Publish lock/unlock as engine state before a confirm can be offered; today it is explicitly unmodelled (`security-desk.tsx:749-752`).
- Publish the gate's NAV delta once and a capped storm damage receipt from one engine authority.
- Redaction: gate and site ids in disclosures; visible copy uses "gate", the site name and words.

## Accessibility

- `open`/`locked`/`blocked` are words + icons + colour (`security-desk.tsx:708-718`); keep the word in each entry's accessible name (`Field 2 - blocked`).
- Access list is a real `<ul>` (`security-desk.tsx:688-723`); keep it semantic and keyboard reachable.
- Keyboard path card -> access list -> repair -> confirm; Escape with discard guard (`action-dialog.tsx:446-463`) and focus returns to the card.
- Money and condition use tabular figures and separators; `exposure` and `write-down` get glossary tooltips.
- Reduced motion keeps the state readable (`global.css:216`).
- At 360 px the gate card and access list stack (list rows use `flex-wrap`, `security-desk.tsx:705`); `Repair`, `Lock`, `Investigate` keep 44 px targets; axe clean with the access list open.

## Player mental model and learnability

- **Prerequisites:** fields, pastures and the yard are entered through gates and access can be blocked.
- **Likely misconception:** "the gate looks closed" means secure. The card already separates physical latch state from the access list (`security-desk.tsx:686-730`) - this is the model to preserve and teach.
- **First success:** repair a failed gate and watch `Field 2` return from `blocked` to `open` on the access list.
- **Teaching order:** what the gate serves, condition and due day, access states, repair, theft contribution.
- **Safe practice:** an early gate failure that blocks a low-stakes field; no gate tutorial exists today.

## Usability risks

- **Leaving a gate open at night** - prevention: an open state row and a night warning linking to the card; recovery: one-confirm lock once modelled, otherwise a visible "not modelled" note.
- **Confusing `locked` with `blocked`** - prevention: each entry carries a word and reason (`security-desk.tsx:694-720`); recovery: expander shows what is blocked and `Fix gate`.
- **Doubting a theft line** - prevention: theft warning names the gate's `+X%`; recovery: receipt lists all factors.
- **Trust risk - a missing exposure read as zero risk** - prevention: `unavailable`/`security unknown` text already used for absent exposure (`security-desk.tsx:737-738`); recovery: receipt lists only known factors.
- **Lock pressed by mistake** - prevention: confirm names the gate and the access it changes; recovery: unlock is one action from the same card.

## Emotional experience and pacing

- **Before:** mild unease from a theft warning or an unreachable field.
- **During:** purposeful checking - condition, access list, repair cost - with the security chip visible; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** order restored; the yard feels closed again.
- **Peak and ending:** the gate closing on the repaired access list is the peak; the next quiet night with no theft is the ending. Remove the ambiguity of a silent failed state.

## Juice and feedback moments

- **Gate repair completes** (level 2): access entries flip to `open` and the security chip improves; reduced motion: instant list; sound: latch click, opt-in.
- **Night gate warning** (level 1): an Inbox item and card state, not a siren; reduced motion: same; sound: none.
- **Theft receipt with gate contribution** (level 2): the gate's share highlights in the breakdown; reduced motion: static; sound: none.

## Open questions

- Can one gate serve both the yard and a pasture, and how should the card show shared risk?
- Is `locked` ever the right daily state, or does it only confuse students?
- What should the map show when two gates serve the same field?

## Acceptance criteria

- [ ] A student can inspect and repair a gate without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Inspection, failure, theft, storm and repair results appear in the journal/inbox and are inspectable.
- [ ] A student can explain how a gate affects access and theft risk.
- [ ] The card shows condition, due day and what it serves (`security-desk.tsx:672-685`).
- [ ] Repair restores access and reduces exposure visibly.
- [ ] Theft losses show the gate's contribution rather than a bare number.
- [ ] NAV reflects condition once and recovers.
- [ ] A rejected action changes nothing; missing exposure reads `unavailable`, never `0%`.
- [ ] Every access entry carries a state word and a reason.
- [ ] At 360 px the card and access list do not overflow and axe is clean.
- [ ] A test would fail if a failed gate's repair did not reopen the named field.

## Core dependencies (out of scope)

- Access gating and theft uplift from gate condition are engine-owned (`security-desk.tsx:601-608` reads published factors).
- Lock/unlock (per-gate latches and allow-lists) is explicitly unmodelled and needs engine work (`security-desk.tsx:749-752`).
- Theft-night loss and its deterrence breakdown must be readable from engine state.
- Storm damage, NAV pricing and the 140-day clock are engine rules.
- Gate assets with condition and access entries must be published - this part already works.
