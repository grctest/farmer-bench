# Security camera - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-09-security-camera.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but the camera has the most explicit "do not overclaim" evidence in the batch. The profile publishes 400,000¢ capital, 30,000¢/yr service, 0.5 kW, `security`, 0.1 h/day saved and no residual hours (`src/farmbench/engine/automation-profiles.ts:154-163`), and the night notice says "Yard cameras monitored overnight; this notice alone changes no state. Theft deterrence applies only while a serviced, powered camera exists and is read by the gated theft-night path" (`src/farmbench/engine/automation-effects.ts:1029-1032`). The frontend carries this honestly: the rule summary says the effect is notice-only (`src/_astro/src/game/automation-plan.ts:715-716`) and `SecurityDesk` openly says "the theft deterrence factor is a tool readout, not a dashboard value" and "the engine's deterrence factor, which this desk cannot show" (`src/_astro/src/components/game/security-desk.tsx:830`, `:1022`). So the honesty requirement is met; the *loop* is not. There is no "Protect the farm" checklist, no camera detail card with condition/power/rule/last-night/next action, no before/after theft chart with labelled contributions, no service-due chip at a documented threshold, and no night report row per asset that says "Ran / Skipped: no power". The `GateAccessCard` even prints a bare "deterrence factor 1.25x" (`security-desk.tsx:737-744`) — exactly the mystery multiplier the prompt forbids.

## What the prompt asks for

- Buy, place, power, bind, service and maintain a camera as a real capital asset with visible upkeep.
- Value legible: theft losses before/after, deterrence contributions (camera, other controls, patrol freshness) labelled, never a guarantee.
- Trade visible: 400,000¢ capital, 30,000¢/yr service, 0.5 kW, 0.1 h/day saved, effect on generator reserve.
- Condition and power honest: wear, service due and outages visible before protection silently stops.
- A complete one-sitting loop: notice risk → buy → bind → verify a night → service → repeat.
- Security desk checklist, camera detail card, purchase dialog, security overview, night report, empty state, power cross-link.
- Sell previews resale and the rule it unbinds; every rejection reversible and state-untouched.
- AI cockpit: purchase/bind/service transcript, condition sparkline, power row and theft-loss chart with decisions marked.
- Accessibility: keyboard path, text+bar condition, tabular ¢/kW/%/h/day, night report as a readable table, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security desk with incidents and control catalogue | yes | partial | no | `SecurityDesk` `security-desk.tsx:758-1029`; control catalogue `:865-924` |
| Notice-only honesty stated | yes | yes | partial | `automation-effects.ts:1029-1032`; `automation-plan.ts:715-716`; `security-desk.tsx:830`, `:1022` |
| Camera detail card (condition/power/rule/last night/next action) | no | partial | no | no camera card; generic installed card `equipment-desk.tsx:2310-2452` |
| Condition bar with service-due threshold | partial | partial | no | generic gauge `target={10}` `equipment-desk.tsx:2379-2390`; GateAccess condition `security-desk.tsx:659-668` |
| Power state on the camera | no | no | no | "Power state" Unavailable `security-desk.tsx:837-838`; generic kW chip `equipment-desk.tsx:2370-2372` |
| Bound rule / on-off toggle | partial | partial | no | generic rule chip `equipment-desk.tsx:2358-2364`; no toggle |
| Night report with Ran/Skipped per asset | no | no | no | generic automation log `automation-plan.ts:381-421`; no security night report |
| Theft-loss before/after chart with labelled contributions | no | no | no | "deterrence factor 1.25x" bare number `security-desk.tsx:737-744`; no chart |
| Purchase preview (capital, service, kW, labour, cap) | no | partial | no | profile `automation-profiles.ts:154-163`; gate/cap on refusal only |
| Service / sell with receipt and rule unbound | partial | partial | no | Service/Sell `equipment-desk.tsx:2414-2446`; sale path `automation-assets.ts:568` |
| Protect-the-farm checklist / empty state | no | no | no | no checklist; generic equipment empty state `:2184-2187` |
| Theft/incident log in inbox | partial | partial | no | theft log `security-desk.tsx:776-777`, `:998-1024` |
| Power cross-link / reserve | partial | partial | no | `power-panel.tsx:130-285`; no camera load row tied to reserve |
| AI condition sparkline / theft chart | no | no | no | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No camera detail card. The Security desk has incidents, control catalogue, alarm inbox, flood watch and gate access (`security-desk.tsx:865-1029`), but no single card naming condition, power source, bound rule, last-night outcome and one next action — the prompt's core loop.
- Deterrence is presented as a mystery multiplier. `GateAccessCard` prints "theft exposure … deterrence factor 1.25x" (`security-desk.tsx:737-744`) while elsewhere the desk admits the factor "cannot show" (`:1022`) and is "not a dashboard value" (`:830`). These two statements conflict; neither gives labelled contributions or a clamped range.
- Power state is explicitly unpublished on this desk (`security-desk.tsx:837-838`), yet the camera needs power to do anything; the generic automation card's kW chip (`equipment-desk.tsx:2370-2372`) is not joined to it.
- No night report per asset. `automationLogEntries` can classify `AUTOMATION_SECURITY_MONITORED` as "Delivered" (`automation-plan.ts:354-364`, `:391-397`), but the message is the notice-only one (`automation-effects.ts:1029-1032`) and there is no "Skipped: no power / no rule / worn" row with deterrence applied.
- No service-due chip at a documented threshold on the Security desk; the generic installed card marks 10% (`equipment-desk.tsx:2379-2390`) but has no one-click service tied to the camera.
- No checklist or empty state. The prompt's four-step "camera → power → rule → patrol" loop has no UI; `SecurityDesk` has no "Protect the farm" card and the equipment empty state is generic (`:2184-2187`).
- No before/after theft chart, no AI condition sparkline or theft-loss chart (`decision-trace-panel.tsx:86-103`).
- Purchase preview does not state capital, yearly service, 0.5 kW, labour saved or the 20-asset cap before commitment; profile data exists (`automation-profiles.ts:154-163`) but only reaches a refusal.

## Proposed UX

- **"Protect the farm" checklist** in the Guided Farm plan queue, appearing after the first theft or valuable inventory: four checkable steps — camera, power, rule, patrol — with a "Verify tonight" button that opens the night report.
- **Camera detail card** in Holdings/Security (reuse `equipment-desk.tsx:2339-2449`): name, condition bar with text status + 10% marker, service-due chip, power badge (grid/generator/none), `security` chip with the notice-only summary (`automation-plan.ts:715-716`), last-night outcome, and one primary next-action button ("Bind rule", "Check power", "Service").
- **Purchase dialog**: "400,000.00 + 30,000¢/yr service + 0.5 kW — protects against theft, shared with patrols — 0.1 h/day saved", current asset count vs cap, cash before → after, and a receipt. Keep the honest note that deterrence is shared and clamped, never a guarantee.
- **Security overview**: a 30-day theft-loss chart with a *labelled* breakdown — camera contribution, other controls, patrol freshness — shown as a clamped range with a plain sentence for screen readers. Replace the bare "deterrence factor 1.25x" (`security-desk.tsx:737-744`) with this; if the engine will not publish contributions, say "contributions not published" rather than inventing them.
- **Night report**: one row per automation asset — "Ran · deterrence applied (see overview)" / "Skipped: no power → Check power" / "Skipped: worn out → Service" / "Skipped: no rule bound → Bind rule" — as a readable table (`security-desk.tsx:998-1024` is the existing theft log to extend).
- **Service/Sell dialogs**: condition before → 100%, fee, cash before → after; Sale previews "resale X¢ — unbinds: night security" and does not leave a dangling duty.
- **Empty state**: "No security cameras yet. A camera deters theft at night, but it needs power and a bound rule."
- **AI cockpit**: a job card with purchase/bind/service calls, a condition-over-time sparkline, a power-load row and a theft-loss chart with decisions marked — at juice level 0-1.

## Data and server needs

- Publish a per-camera status slice with condition, power source, bound rule, last-night outcome and next action; the Security desk currently says power is unpublished (`security-desk.tsx:837-838`).
- Publish labelled deterrence contributions and a clamped outcome range, or keep the explicit "not published" disclosure — do not leave a bare multiplier (`security-desk.tsx:737-744`, `:1022`).
- Publish a per-asset night report row derived from `automationLogEntries` (`automation-plan.ts:381-421`) with an enabling action per skip reason.
- Publish the purchase profile (capital, service, kW, labour, asset cap) to the buy form from `automation-profiles.ts:154-163`, not only on refusal.
- Publish a condition threshold with a one-click service action on the camera card; reconcile the generic gate (`equipment-desk.tsx:2379-2390`) with the desk.
- Publish a 30-day theft-loss series with before/after comparison for the overview chart.
- Publish the AI condition sparkline and theft chart inputs; the trace currently carries tool names only (`decision-trace-panel.tsx:86-103`).
- Redaction: asset/rule ids are hover titles; labels are "Yard security camera" and "Night security" in words.

## Accessibility

- Keyboard path: checklist card → camera row → dialog fields → confirm; focus lands on the dialog title and returns to the row on close (`action-dialog.tsx:264`, `:312-314`).
- Condition is text + labelled progress bar, never colour alone; `MetricGauge` (`components/common/game-ui.tsx:138-202`, `:192`) reads "82% of 100 (target 10%)" and should add "service due at 10%".
- ¢, kW, %, h/day use tabular figures and units; the night report is a table with a text summary and the deterrence breakdown a plain sentence (`security-desk.tsx:998-1024` is already prose-backed).
- Reduced motion removes any map pulse/night animation; nothing essential is carried only by animation. At 360 px the card, night report table and checklist stack without horizontal overflow (table becomes labelled rows), row actions and dialog controls keep 44 px targets, axe clean with the purchase dialog open.

## Player mental model and learnability

- **Prerequisites:** valuable inventory can be stolen and protection usually takes several measures.
- **Likely misconception:** one camera guarantees no theft. Deterrence is shared and clamped (`automation-effects.ts:1029-1032`); the overview must show labelled contributions, not a multiplier. Today the UI contradicts itself (`security-desk.tsx:737-744` vs `:1022`).
- **First success:** complete the four-step checklist and read a night report that says "Ran" with the deterrence applied.
- **Teaching order:** theft-loss line → purchase and costs → rule binding → power and night report → service and patrol pairing.
- **Safe practice:** appears after the first theft or valuable inventory; the checklist walks the loop once with no real loss in the practice step.

## Usability risks

- **Buying without power or rule** - prevention: checklist shows four steps and the card names condition, power, rule, next action; recovery: each missing step has a button.
- **Reading deterrence as a guarantee** - prevention: copy states shared and clamped; recovery: 30-day chart shows the actual outcome.
- **Ignoring condition decay** - prevention: service-due chip at the documented threshold; recovery: one-click service.
- **Selling leaves a dangling duty** - prevention: sale preview lists the rule; recovery: unbinding happens in the same action.
- **Trust risk — a bare multiplier and a claim of no-state effect** - prevention: label contributions and show the notice-only wording; recovery: the loss chart is the only outcome evidence.
- **A missing condition/power value read as fine** - prevention: "not available" and an unpowered camera is a named state; recovery: next-action button covers power, service and rule.
- **A disabled Buy with no visible reason** - prevention: at the cap/short cash/duplicate, button states which and the alternative; recovery: message links to the existing asset or finance.

## Emotional experience and pacing

- **Before:** a sting — something was taken, or something valuable is unguarded.
- **During:** purposeful setup — a short checklist with clear costs.
- **After:** guarded calm, backed by a night report rather than a vague feeling.
- **Peak and ending:** the first night report with "Ran" is the peak; the 30-day theft-loss comparison is the ending. Remove false safety — never "you feel safer."

## Juice and feedback moments

- **Night report** (level 1): one row per asset with status and deterrence applied; reduced motion: same table; sound: none.
- **Checklist completion** (level 2): four steps check off and the map badge appears; reduced motion: instant checks; sound: none.
- **Theft comparison** (level 2): before/after loss chart settles with a plain sentence; reduced motion: data table; sound: none.

## Open questions

- Can a student tell what patrol freshness contributes without a patrol-system explainer?
- Is a single camera ever worth 400,000¢ against typical theft losses?
- Should the deterrence clamp be explained in numbers or kept as a range?

## Acceptance criteria

- [ ] A student can buy, bind and power a camera without reading JSON or a tool name.
- [ ] The camera card always shows condition, power, bound rule and one next action, with disabled reasons in text.
- [ ] The purchase preview includes capital, yearly service and 0.5 kW before confirmation.
- [ ] Deterrence is explained as shared and clamped; copy never implies a guarantee and no bare multiplier is shown.
- [ ] A service-due warning appears at the documented threshold with one-click service.
- [ ] The night report explains every skipped execution and never silently drops protection.
- [ ] Selling previews resale and unbinds the rule without a dangling duty.
- [ ] The theft-loss comparison is visible in the journal and can be reopened.
- [ ] A missing condition, power or reserve reading says "not available," never 0 or full.
- [ ] At 360 px the card, night report and dialogs do not overflow and axe is clean with the purchase dialog open.
- [ ] A test would fail if the notice-only statement disappeared or a skipped night read "Ran."

## Core dependencies (out of scope)

- Theft-event generation, the final deterrence clamp and condition-decay arithmetic live in the core; the camera's night effect is notice-only (`automation-assets.ts:719`, `automation-effects.ts:1029-1032`).
- Power availability and generator reserve are engine-owned; the UI reads and explains them (`power-panel.tsx:130-285`).
- Making the camera itself directly reduce theft would require an engine change; the UI can only present the disclosed deterrence factor and history honestly.
