# Security camera - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-09-security-camera.md` against the current FarmBench dashboard.

## Verdict

Partially supported: `install_security_control` and `get_security_status` are reachable through More Tools and their output lands in the inbox, but there is no camera asset card, night report, power panel or deterrence comparison anywhere in the dashboard.

## What the prompt asks for

- Buy, place, power, bind and maintain a security camera as a capital asset with visible capital cost, yearly service and kW load.
- Show a camera detail card with condition, service-due state, power source, bound rule, last-night outcome and one next action.
- Explain deterrence honestly: theft losses before/after, labelled contributions from camera, other controls and patrol freshness, and the clamped outcome range.
- Produce a night report row per automation asset explaining "Ran", "Skipped: no power", "Skipped: worn out" or "Skipped: no rule bound".
- Warn before protection silently stops: service due at 10% condition, outage banner when the grid fails and backup cannot carry the load.
- Preview the full first-year cost, load impact on backup hours and asset-cap count before purchase; preview resale and rule unbinding before sale.
- Offer a Guided Farm "Protect the farm" checklist (camera → power → rule → patrol) and a follow-up card when condition is low.
- Reject invalid purchases specifically and non-destructively: shortfall, cap reached, duplicate, no rule, no power.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy/install a camera | partial | partial | partial | No `automation` verb in `action-catalog.ts`; `install_security_control` is a specialist tool reachable only via `tool-index-dialog.tsx` and the generic `action-dialog.tsx` |
| Camera detail: condition, power, rule, last night | no | no | partial | `get_security_status` is informational, so its text appears in `InboxCard` / the journal inbox tab; no dedicated card |
| Holdings list of automation assets | no | no | no | `holdings-card.tsx` has only Animals, Equipment, Workers, Buildings, Inventory; `FarmBoard` renders fields, herds and buildings only |
| Night report per asset | no | no | partial | No night-report component; phase banner in `Hud` only; AI log in `AIScreen.tsx` is raw job output |
| Theft-loss / deterrence breakdown | no | no | no | Nothing in `TurnContext` (`protocol.ts`) or the frontend consumes theft or deterrence data |
| Service-due warning + one-click service | partial | partial | no | Alerts appear in the journal alerts tab and `AlertList` with an `enablingTool` chip, but there is no condition threshold or one-click service |
| Power panel and backup reserve | no | no | no | No power or generator UI in any screen |
| Purchase/sale preview | partial | partial | no | `Preview` in `action-dialog.tsx` depends on the tool accepting dry-run; no capital + service + kW summary |

## Gaps

- `action-catalog.ts` has no automation definitions, so cameras never appear in the Guided Farm chore groups; they are hidden behind More Tools.
- `TurnContext` exposes no automation-asset, power, theft or deterrence projections, so no component can render them.
- `FarmBoard` has no building/asset badge layer for a camera, generator or patrol.
- `JournalPanel`'s alerts tab shows a message only; it does not group by asset or show condition.
- `AIScreen.tsx` shows a plain-text log and a link to the run transcript; there is no condition sparkline, power-load row or theft chart with decision markers.

## Proposed UX

Add an **Automation** verb group to Guided Farm with a **Security** section. Selecting a camera opens a right-rail **Security camera** card: condition bar with text ("Condition 62% · service soon"), power badge (Grid / Generator / None), bound-rule chip ("Night security"), last-night row ("Ran · deterred 1 incident, shared with patrol") and a primary button that changes with state ("Bind rule", "Service now", "Buy camera"). The purchase dialog leads with a cost summary (capital 400,000¢, service 30,000¢/yr, load 0.5 kW, backup impact "about 2 fewer backup hours"), the cap meter ("1 of 3 automation assets"), an honest deterrence note, and Confirm/Cancel.

Primary flow: (1) a "Protect the farm" card appears when inventory value is high or a theft is journalled; (2) the player opens it and sees a four-step checklist with the current step expanded; (3) buying opens the preview dialog, then posts a ledger line and adds a camera row; (4) binding the rule is a select plus "Bind"; (5) the next morning a night-report card lists each asset's outcome; (6) a condition-low card offers "Service now" in one click. A **Security overview** panel shows a 30-day theft-loss line, three labelled contribution bars (camera, other controls, patrol freshness) and a sentence "These controls share one deterrence cap; a camera alone cannot guarantee zero theft." Selling opens a dialog that previews resale value and the rule that will be unbound.

## Data and server needs

- `TurnContext` projections in `observation.ts`: `automationAssets[]` (`assetId`, `kind`, `conditionPct`, `poweredBy`, `boundRule`, `lastNightOutcome`, `upkeepCentsPerYear`, `loadKw`), `security` (`theftLossCents30d`, `deterrenceContributions[]`, `clampedRangePct`, `patrolFreshness`), and `power` (`gridOnline`, `loadKw`, `generatorReserveKw`, `backupHours`).
- Optionally a `SessionDetail` route `GET /api/sessions/:id/automation` in `manager.ts`, but the existing turn-context route is enough if the projections are added.
- `get_security_status` already returns the raw facts; keep it informational so it lands in the inbox, and add a structured projection rather than parsing inbox text.
- No protocol redaction change is needed beyond the existing seed redaction.

## Accessibility

- Keyboard path: "Protect the farm" card → camera row → dialog fields → Confirm; the dialog is focus-trapped (`useFocusTrap`) and focus returns to the row on close.
- Condition is text plus a labelled progress bar, never colour alone; power and rule chips carry words.
- Units: ¢, kW, %, h/day with tabular figures.
- The night report is a real table with a one-sentence text summary; the theft chart has a data-table alternative.
- `prefers-reduced-motion` removes the map pulse and night animation; nothing essential is conveyed only by animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The camera card always shows condition, power, bound rule and the single best next action.
- [ ] The purchase preview includes capital, yearly service and power load before confirmation.
- [ ] Deterrence copy is explicitly shared across controls and never guarantees zero theft.
- [ ] A service-due warning appears at 10% with a one-click service action.
- [ ] The night report explains every skipped execution.
- [ ] Selling previews resale and unbinds the rule without a dangling duty.

## Core dependencies (out of scope)

- Theft-event generation, the final deterrence clamp and condition-decay arithmetic are engine-owned; the UI can only present the disclosed factor and history.
- Power availability and generator reserve are engine-owned; the UI reads and explains them rather than recomputing them.
- The camera's Night effect is notice-only; making the camera directly reduce theft would be an engine change.
