# Gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-06-gate.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - the gate's only engine consequence today is a theft-uplift multiplier, and the dashboard has no gate surface at all; an access list, lock state and blocked-field story need access-gating state before the UI can promise them.

## What the prompt asks for

- Show gate condition, the 140-day inspection clock and the failed state in one card.
- Make access and security consequences concrete: blocked field access and higher theft exposure.
- Let the player repair through a construct work order and verify access returns.
- Teach the difference between "the gate looks fine" and "the gate is actually secure".
- Keep NAV and storm damage honest and single-posted.
- Guided Farm: `Livestock and security` gate rows with condition and due day, a banner on the affected field or yard, and security warnings that link here.
- Manual: `More tools` > `Infrastructure`, inspect/repair/construct, and a service panel for fields, pastures and yard access.
- AI cockpit: a `Boundary watchlist` with condition, due day, exposure and the model's calls.
- Screens: gate card, access list (`open`, `locked`, `blocked` with reasons), repair sheet, theft warning with `Gate contributed +X%`, receipts and an empty state.
- Feedback: what is restored before repair; failure raises explained exposure; no unexplained theft.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate condition, due day and failed state visible | no | partial | no | the gate asset is projected as `{id, kind, conditionPct, dueDay, failed}` (`observe-views.ts:2288-2296`) but no gate-specific desk renders it; the Drainage card filter excludes it (`water-desk.tsx:369-373`), leaving only the generic records list (`records-dialog.tsx:79-108`) |
| 140-day inspection clock | no | no | no | `infrastructureDueDay('gate')` is engine-only (`infrastructure-service.ts:59-60`); no countdown or deadline reaches the UI |
| Failed gate raises theft exposure | partial | partial | no | `THEFT_UPLIFT_BY_ASSET` gate 0.2 (`farm-security.ts:78`) feeds `theftExposureFactor` (`farm-security.ts:86-95`) and one perimeter alert (`farm-security.ts:580-593`) |
| Blocked field access from the gate | no | no | no | `DRAINAGE_ASSET_KINDS` excludes gate (`infrastructure-service.ts:180-185`), so `infrastructureFieldGate` and the scheduler never block on a gate (`infrastructure-service.ts:319-344`) |
| Access list with `open` / `locked` / `blocked` | no | no | no | no access state is modelled or projected for gates |
| `Lock` / `unlock` action | no | no | no | no gate action exists in `action-catalog.ts` or the tool registry |
| `Inspect` / `Repair` / `Construct` actions | no | no | no | the generic infrastructure tools exist (`registry/infrastructure.ts:234-390`) but have no catalog entries |
| Theft warning with gate contribution | no | no | no | the theft ledger memo is `Theft loss: <event id>` (`transfers-night.ts:195`); the contribution is applied but not itemized (`transfers-night.ts:205-216`) |
| Night gate warning | no | no | no | no gate-open-at-night state exists to warn about |
| Repair sheet and receipts | no | no | no | no gate receipt is produced; storm and NAV lines are generic (`scoring-nav-helpers.ts:35-48`) |
| Empty state teaching what a gate is | no | no | no | no gate section or empty state exists in the dashboard |
| Boundary watchlist and model calls | no | no | partial | the AI cockpit is a job log/timeline (`AIScreen.tsx:167-213`); no boundary panel exists |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- Access gating is absent: a failed gate never blocks a field, pasture or yard, because only drainage kinds are consulted (`infrastructure-service.ts:180-185`, `infrastructure-service.ts:319-344`). The prompt's core loop has no engine state behind it.
- There is no gate access state to list: nothing in `FarmState` records which fields, pastures or yard entries a gate serves, and no `open` / `locked` / `blocked` state exists.
- The gate has no UI surface: it is not in the Drainage card (`water-desk.tsx:369-373`), has no office tab, no glossary entry (`glossary.ts:18-430`) and no `explainCode` copy (`language.ts:3-30`).
- The theft path hides the gate's share: `theftDeterrenceFactor` combines controls, patrol, cameras and perimeter exposure (`farm-security.ts:469-502`) but the receipt is one memo line (`transfers-night.ts:195`).
- `securityStatusView` already reports `failedPerimeterAssetIds` and both factors (`farm-security.ts:504-557`), yet no dashboard surface calls `get_security_status`.
- `desks.infrastructure.assetWatch` carries a gate row with `theft` affect (`observe-views.ts:1954-1985`) and is projected every turn (`observe-views.ts:2253`), but nothing renders it.
- No night warning, no open-gate state, no lock action and no one-confirm remedy.
- No inspection deadline for the 140-day clock, so the gate only appears when it has already failed.
- Storm and NAV effects are invisible: the write-down is folded into scoring (`scoring-nav-helpers.ts:35-48`) and the receipt is generic inbox text.

## Proposed UX

- **Buildings & works > Livestock and security (Guided Farm):** `Gate G-1` row with a condition bar, `Condition 34%`, `Inspect in 2 days`, `Serves: Yard, Field 2, Pasture 1`, an access chip (`2 open · 1 blocked`) and a theft-exposure chip.
- **Gate card:** id, condition, due day and countdown, status, served entries, last inspected, security chip, and `Inspect` / `Repair` / `Lock` buttons. The security chip opens the deterrence breakdown.
- **Access list:** one row per served entry - `Field 2 - blocked - gate failed`, `Yard - open`, `Pasture 1 - locked` - each with a reason and an inline `Fix gate` when blocked.
- **Repair sheet (preview):** crew, machine, days, cost, condition after, and `Restores access: Field 2` plus the exposure change (`Theft exposure 1.42x -> 1.18x`).
- **Theft warning:** `Theft risk is elevated - Gate G-1 contributed +20% exposure` with `Fix gate` and `See breakdown`.
- **Theft receipt:** severity loss before multipliers, each factor line, the capped final loss and the cash after - the gate's share highlighted, never a bare number.
- **Receipts:** inspection, failure (served entries blocked), storm cap, repair (access restored and exposure down), NAV line.
- **Empty state:** "No gates yet. Gates control who and what enters your farm. Add one from the Shop."
- **Primary flow:** theft warning or blocked field -> open gate card -> read access list and security chip -> inspect -> repair preview -> confirm -> access entries flip to open -> exposure drops -> NAV line posts.
- **Manual:** a gate table with served entries and columns for access state, condition, due day and exposure, plus `Inspect`, `Repair`, `Construct`, `Lock` and `Unlock`.
- **AI cockpit:** a Boundary watchlist with gate id, condition, due day, access states, exposure factor, the model's calls and the post-repair state - read-only and sober.

## Data and server needs

- Model gate access state (`open` / `locked` / `blocked`) per served entry in `FarmState`, or explicitly scope the gate to theft only and say so in the card.
- Project served entries per gate and render `assetWatch` gate rows (`observe-views.ts:1954-1985`, `observe-views.ts:2253`).
- Expose `overdueDays`, `daysUntilDue`, `repairCostCents` and `serviceFactor` from `get_infrastructure_status` (`registry/infrastructure.ts:391-443`).
- Surface `theftDeterrenceFactor`, `theftExposureFactor` and `failedPerimeterAssetIds` from `get_security_status` (`farm-security.ts:504-557`).
- Persist the theft multiplier breakdown on the ledger line (`transfers-night.ts:195-216`).
- Push gate due days into the deadline list (`observe-alerts.ts:860-900`) and add catalog actions `gate-inspect`, `gate-repair`, `gate-lock`, `gate-unlock`.

## Accessibility

- Access states are words plus icons (`open`, `locked`, `blocked`), never colour alone; the exposure chip has a text value.
- The access list is a real list with reasons, and each blocked entry is keyboard reachable.
- Focus moves into the repair sheet and returns to the gate row after confirm.
- Money, condition and multipliers carry units and separators; no raw `GATE_FAILED` string reaches the player.
- Reduced motion keeps the access flip and exposure change instant and legible.

## Player mental model and learnability

- **Prerequisites:** the student knows fields, pastures and the yard are entered through the gate and that access can be blocked.
- **Likely misconception:** "the gate looks closed" means secure. The card must separate the physical latch state from the access entries and the security chip.
- **First success:** repair a failed gate and watch `Field 2` return from `blocked` to `open` on the access list.
- **Teaching order:** what the gate serves, condition and due day, access states, repair, then theft contribution.
- **Safe practice:** an early gate failure that blocks a low-stakes field before animals or harvest depend on it.

## Usability risks

- **Leaving a gate open at night without noticing** - prevention: a night warning and a row that shows the open state; recovery: the warning links to the card and a one-confirm lock.
- **Confusing `locked` with `blocked`** - prevention: each entry carries a word plus the reason; recovery: the entry expands with `Fix gate`.
- **Doubting a theft line** - prevention: the warning names the gate's contribution; recovery: the receipt lists every deterrence factor.
- **Trust risk: promising access control the engine does not enforce** - prevention: the card labels theft-only consequences honestly until gating exists; recovery: the access list is only shown when it is real.

## Emotional experience and pacing

- **Before:** mild unease from a theft warning or an unreachable field.
- **During:** purposeful checking - condition, access list, repair cost - with the security chip visible.
- **After:** order restored; the yard feels closed again.
- **Peak and ending:** the access list flipping to `open` after repair is the peak; the next quiet night with no theft is the ending.

## Juice and feedback moments

- **Gate repair completes** (level 2): access entries flip to `open` one by one and the security chip improves; reduced motion: instant list update; sound: a latch click, opt-in.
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

## Core dependencies (out of scope)

- Access gating and theft uplift from gate condition are engine-owned (`infrastructure-service.ts:180-185`, `farm-security.ts:76-95`).
- The asset list must be exposed in the observation projection (`observe-views.ts:2288-2296`).
- Theft-night loss and its deterrence breakdown must be readable (`transfers-night.ts:195-216`).
- Storm damage and NAV pricing come from the engine (`scoring-nav-helpers.ts:35-48`).
- The 140-day clock and inspection risk are engine rules (`infrastructure-service.ts:59-60`).
