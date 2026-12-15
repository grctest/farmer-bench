# Gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-06-gate.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Security desk's `Gate access` card already shows gate condition, due day, overdue days, last inspected, the served field, lock state, an access list and the perimeter theft exposure with the gate's contribution; but the card has no inspect, repair or lock verb, the `locked` access state is never emitted, the failure reason overclaims a pasture block the engine does not implement, there is no night warning, and no receipt closes the loop.

## What the prompt asks for

- One card showing gate condition, the 140-day inspection clock and the failed state.
- Concrete access and security consequences: blocked field access and higher theft exposure.
- Repair through a construct work order, then verify that access returns.
- Teach the difference between "the gate looks fine" and "the gate is actually secure".
- Keep NAV and storm damage honest and single-posted.
- Guided Farm: `Livestock and security` group with condition and due day, a banner on the affected field or yard, and security warnings linking here.
- Manual: `More tools` -> `Infrastructure`, inspect/repair/construct and a service panel for fields, pastures and yard access.
- AI cockpit: a `Boundary watchlist` with condition, due day, exposure and the model's calls.
- Screens: gate card (`Serves: Yard, Field 2, Pasture 1`, security chip), access list with `open`/`locked`/`blocked` and a reason, repair sheet, theft warning with `Gate contributed +X%` and `Fix gate`, receipts and a teaching empty state.
- Actions: inspect, repair, construct, view access, lock/unlock with one confirm that names the target state, flood protection and scheduled inspection.
- Feedback: restored access and security before repair, an explained exposure rise on failure, a capped storm receipt, one repair cost, warnings (gate open at night, failed, storm, overdue), and a theft line that shows the deterrence factors.
- In-dialog receipt with condition before → after and access restored; the deal visible before commitment.
- Progression: unlock with the first access or security tutorial, with mastery badges.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate card with condition and failed state | yes | yes | partial | `Gate access` card renders condition gauge, failed/passable badge and lock state (`security-desk.tsx:584-760`) from the engine gate slice (`observe-views.ts:2875-2907`) |
| 140-day inspection clock and overdue | partial | partial | partial | due day, `daysUntilDue` and `overdueDays` print on the card (`security-desk.tsx:668-679`); `daysUntilDue` is `max(0, dueDay - clock.day)` (`observe-views.ts:2891`), so it ignores the year index that `infrastructureOverdueDays` honours (`infrastructure-service.ts:103-115`); no teaching |
| Serves yard, fields, pastures | partial | partial | partial | one `servesFieldId` prints as `Serves field X` or `yard and all fields` (`security-desk.tsx:668-673`); the asset carries one `fieldId` (`infrastructure-assets.ts:181-186`), not a list |
| Access list with state word and reason | partial | partial | partial | each entry prints name, state badge and reason (`security-desk.tsx:692-722`); the projection emits only `open` or `blocked` (`observe-views.ts:2898-2906`), never `locked`, and always one entry |
| Failure reason is truthful | no | no | no | a failed gate's reason says `pasture assignment is blocked` (`observe-views.ts:2903`), but no pasture gate reads a gate asset: `infrastructureFieldGate` covers only drainage kinds (`infrastructure-service.ts:180-185`) and rotation reads the paddock fence (`grazing.ts:485-520`) |
| Repair from the card with preview | partial | partial | partial | no verb on the gate card; the Water desk watch row opens `repair_infrastructure_asset` (`water-desk.tsx:2105-2115`; `registry/infrastructure.ts:303-414`); the generic dry-run preview (`action-dialog.tsx:427-520`) does not name the access entries restored |
| Construct improvement | no | partial | partial | construct work orders accept `assetId` (`registry-work-orders.ts:407-430`); no Guided verb stages one |
| Lock / unlock with one confirm | no | no | no | no lock tool exists; `lock.installed` is derived from a `lock` security control at the site (`observe-views.ts:2881-2887`), and the card only prints it (`security-desk.tsx:723-726`) |
| Theft warning with `Fix gate` link | partial | partial | no | the perimeter line prints exposure, `gate contributed +X%` and deterrence (`security-desk.tsx:733-741`); there is no warning card and no link |
| Missing exposure reads `Not published`, never 0 | partial | partial | no | the card says `unavailable` when the factor is absent (`security-desk.tsx:733-735`), but the engine always publishes a number (`farm-security.ts:96-106`), and no `security unknown` state exists |
| Receipts (inspection, failure, storm, repair, NAV) | partial | partial | no | failure notices and `INFRASTRUCTURE_FAILED` copy exist (`infrastructure-service.ts:291-295`; `language.ts:213-214`); no gate-specific receipt or NAV line |
| Empty state that teaches | yes | yes | partial | `No gates yet. Gates control who and what enters your farm.` (`security-desk.tsx:611-612`) |
| Accessible list and state words | partial | partial | partial | the list uses text state badges, not colour only (`security-desk.tsx:692-722`); entries have no reasons link to an action and there is no expand-to-blocked view |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The `Gate access` card is read-only: no `Inspect`, `Repair`, `Construct` or `Schedule inspection` button, even though those tools are available in the tool index (`registry/infrastructure.ts:263-414`).
- `locked` is dead vocabulary: the access entry type allows it (`protocol.ts:2100-2108`), but the projection only ever writes `open` or `blocked` from `failed` (`observe-views.ts:2898-2906`), and no lock/unlock action exists.
- The failed-gate reason asserts a pasture block that is not implemented (`observe-views.ts:2903` against `infrastructure-service.ts:180-185` and `grazing.ts:485-520`); this is a trust defect on a consequence line.
- The gate's contribution is the uncapped uplift (`theftUpliftForKind`), while the total exposure is capped at 2x (`farm-security.ts:96-106`); the card can show `+20%` when the marginal loss effect is smaller, and it never says the figure is pre-cap.
- No theft warning surface: the perimeter sentence is buried in the gate card, with no `Fix gate` link, no Inbox item and no nightly open-gate alert.
- `daysUntilDue` on the gate slice has the same year-rollover defect as the watch row (`observe-views.ts:2891`).
- Gates are silently truncated at `MAX_GATE_ROWS = 24` (`observe-views.ts:2399-2400`, `2876`) with no "and N more" indicator.
- No gate receipt: inspection, failure, storm, repair and NAV events produce notices or ledger lines but no card that keeps condition before → after and access entries restored.

## Proposed UX

- **Gate card upgrade (Security desk):** keep the condition gauge and access list, add a status strip (`Passable`, `Failed - Field 2 blocked`, `Overdue 4 days`), a `Serves` line that lists every entry as chips (`Yard`, `Field 2`, `Pasture 1`), and a footer with `Inspect`, `Repair`, `Lock yard gate` and `Schedule inspection`.
- **Access list entry:** name, a state word with an icon (`open ◇`, `locked ▣`, `blocked ⛔`), the reason, and an expander that says what is blocked and offers `Fix gate`.
- **Lock confirm:** one dialog that names the gate and the consequence (`Lock yard gate - blocks Field 2 access for machines`) with `Lock` / `Cancel`; unlock is one action from the same card and the banner says what reopened.
- **Theft warning strip:** `Gate F-2 contributed +12% to theft exposure (capped) - fix gate` with the factor list behind `Why?`.
- **Repair sheet:** cost, days, condition before → after, `Restores access: Field 2 (blocked → open)` and `Cash after`; confirm posts one cost line.
- **Primary flow:** a blocked field or a theft warning → the gate card opens with the failed gate preselected → inspect returns a risk band → repair previews cost, days and restored entries → confirm → entries flip to `open` → the theft chip steps down → the receipt keeps both transitions.
- **Night warning:** one Inbox item (`Yard gate left unlocked at night`) with `Lock it` and `Dismiss`; never a siren.
- **Empty state:** keep the current sentence and add `Register a gate from Infrastructure tools, then assign it to the yard or a field.`

## Data and server needs

- Add `lastInspectedDay`, `repairCostCents`, `serviceFactor`, `overdueDays` and a `serves: string[]` list to the gate slice (today: `protocol.ts:2070-2108`; `observe-views.ts:2875-2907`).
- Emit `locked` from a real lock state, or remove it from the type until a lock action exists (`protocol.ts:2100-2108`).
- Fix the access reason to state only what the engine does (`theft exposure rises`), and add the pasture line only if the engine starts gating on the gate (`observe-views.ts:2903`).
- Publish the capped marginal contribution alongside the raw uplift, or label the raw figure `before cap` (`farm-security.ts:96-106`).
- Add gate actions to the catalog with `assetId` prefill and a `targetState` for lock/unlock (`action-catalog.ts:2605`).
- Add a gate-specific receipt entry to the journal summariser (`language.ts:213-214`).
- Keep access gating, theft uplift and the 140-day risk in the engine (`farm-security.ts:96-118`; `infrastructure-service.ts:47-76`).

## Accessibility

- `open`, `locked` and `blocked` are words plus icons, never colour alone.
- The access list is a real list; each entry's state word is part of its accessible name (`Field 2 - blocked`).
- Keyboard path: gate row → card → access entry → repair sheet → confirm, with focus returned to the gate row and `Escape` closing without spending cash.
- Money and condition carry units and separators (`$1,250`, `34%`, `140 days`).
- Reduced motion keeps the entry state changes; only the flip animation is removed (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows fields, pastures and the yard are entered through the gate and that access can be blocked.
- **Likely misconception:** "the gate looks closed" means secure. The card must separate the physical latch state, the access entries and the security chip.
- **First success:** repair a failed gate and watch `Field 2` return from `blocked` to `open`.
- **Teaching order:** what the gate serves, condition and due day, access states, repair, theft contribution.
- **Safe practice:** an early gate failure that blocks a low-stakes field before animals or a harvest depend on it.

## Usability risks

- **Confusing `locked` with `blocked`** - prevention: each entry carries a word plus the reason; recovery: the entry expands to what is blocked and `Fix gate`.
- **Lock pressed by mistake at night** - prevention: the confirm names the gate and the consequence; recovery: unlock is one action from the same card.
- **Trust risk: a failed gate claiming a pasture block that never happens** - prevention: the reason states only the real theft effect; recovery: correct the copy and the engine reason together.
- **A missing exposure figure read as zero risk** - prevention: `Not published` plus `security unknown`, never `0%`; recovery: the theft receipt lists the factors that were known.

## Emotional experience and pacing

- **Before:** mild unease from a theft warning or a field that cannot be reached.
- **During:** purposeful checking - condition, access list, repair cost - with the security chip visible.
- **After:** order restored; the yard feels closed again.
- **Peak and ending:** the repaired access list closing the gate is the peak; a quiet night with no theft is the ending.

## Juice and feedback moments

- **Gate repair completes** (level 2): the access entries flip to `open` one by one and the security chip improves; reduced motion: instant list update; sound: a latch click, opt-in.
- **Night gate warning** (level 1): an Inbox item and a card state, not a siren; reduced motion: same; sound: none.
- **Theft receipt with gate contribution** (level 2): the gate's share highlights within the breakdown; reduced motion: static highlight; sound: none.

## Open questions

- Can one gate serve both the yard and a pasture, and how should the card show the shared risk?
- Is `locked` ever the right state for daily work, or does it only confuse students?
- What access state should the map show when two gates serve the same field?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a gate affects access and theft risk.
- [ ] The gate card shows condition, due day and what it serves.
- [ ] Repair restores access and reduces exposure visibly.
- [ ] Theft losses show the gate's contribution rather than a bare number.
- [ ] NAV reflects condition once and recovers.
- [ ] A rejected action changes nothing.
- [ ] Every access entry carries a state word and a reason, and `locked` only appears when a lock action exists.
- [ ] A missing exposure or condition reads `Not published`, never zero or `0%`.
- [ ] Lock and unlock each require one confirm that names the gate and the affected access.
- [ ] A test names the behaviour: a failed gate blocks the named field and the repair reopens it.

## Core dependencies (out of scope)

- Access gating and theft uplift from gate condition are engine-owned (`farm-security.ts:96-118`; `infrastructure-service.ts:180-185`).
- The asset list must be exposed in the observation projection (`observe-views.ts:2875-2907`).
- Theft-night loss and its deterrence breakdown must be readable (`transfers-night.ts:181-250`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1392-1421`; `infrastructure-service.ts:353-359`).
- The 140-day clock and inspection risk are engine rules (`infrastructure-service.ts:47-76`).
- A physical gate open/closed state and lock semantics are engine work; the UI cannot invent them.
