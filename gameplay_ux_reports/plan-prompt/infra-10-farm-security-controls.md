# Farm security controls - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-10-farm-security-controls.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Security controls, patrols, alarms and a status tool exist in Manual mode, but there is no deterrence meter, control catalogue, alarm inbox or theft receipt in the dashboard.

## What the prompt asks for

- A `Security` card with a deterrence meter, installed controls and `Patrol` / `Investigate` actions; theft and alarm events in the Inbox and on the Deadline wall.
- A deterrence meter from `Low` to `High` with a numeric factor and a `Why?` breakdown (cameras, controls × condition, patrol recency, exposure, cap).
- A control catalogue: name, one-line effect, cost, coverage, power need, 365-day persistence and `Install`.
- An installed-controls list with site, installed/expires day, condition, coverage contribution and `Remove`.
- A patrol panel with last patrol day, `deterrence active for N days`, cost and worker picker.
- An alarm inbox with `Investigate` / `Dismiss` (dismiss warns it stays unresolved) and an investigation report with outcome and loss effect.
- A theft receipt: loss amount, account, and the deterrence breakdown with each contribution.
- `Records > Security` history; guards against duplicate install and stacking beyond the cap.
- An AI cockpit security monitor with the breakdown before/after each model call.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Security card with deterrence meter | no | no | no | No Security card; observation `security` (`observe.ts:223`) not projected |
| Control catalogue with prices | no | partial | no | `install_security_control` generic form; no catalogue table |
| Installed controls list | no | partial | no | `get_security_status` inbox text |
| Patrol panel / clock | no | partial | no | `run_security_patrol` generic tool; no clock display |
| Alarm inbox + investigate | partial | partial | no | `InboxCard`/journal shows tool messages; `raise/investigate_security_alarm` tools; no alarm object |
| Theft receipt with breakdown | no | no | no | Loss posts in ledger/notice; no UI receipt with factors |
| Duplicate-install guard | no | partial | no | Engine message via `explainCode`; no existing-control card |
| Records > Security | no | partial | no | `RecordsDialog` flat ids |
| AI security monitor | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Security card; `action-catalog.ts` has no security verbs, so controls are generic specialist tools.
- `TurnContext` does not project installed controls, deterrence factor, patrol recency or alarms; `securityStatusView` exists engine-side but is not surfaced.
- Alarms are not first-class objects in the inbox: there is no investigate/dismiss state or outcome report.
- A theft loss cannot be traced to its deterrence factors in the UI.
- The catalogue has no comparison surface for cost, coverage, power and persistence.

## Proposed UX

- **Security card** (Money desk/Buildings & works): deterrence meter with numeric factor and band, `Why?` disclosure listing each factor, installed controls summary, patrol status, `Harden`, `Run patrol`, `View alarms`.
- **Control catalogue dialog**: table with name, effect, cost, coverage, power, persistence and `Install`; a footer compares the selected control with the current meter value after install.
- **Installed controls list**: each row with site, installed/expires, condition, contribution and `Remove`.
- **Patrol panel**: last patrol, `active for N more days`, cost, worker picker, confirm.
- **Alarm inbox**: alarm time, site, `Investigate` (worker picker, cost, hours) and `Dismiss` with a warning that it stays unresolved.
- **Investigation report**: responder, hours, cost, outcome, loss effect.
- **Theft receipt**: loss, account, and a factor table with contributions, plus `What would have helped` (non-blaming).
- **Primary flow**: (1) read deterrence `Low`; (2) open catalogue and compare; (3) install with cost preview; (4) meter rises; (5) schedule a patrol; (6) alarm fires; (7) investigate; (8) report; (9) theft receipt explains the loss.

## Data and server needs

- Add a `security` projection: deterrence factor and band, factor contributions (cameras, controls with coverage/condition, patrol recency days, exposure from fences/gates, cap), installed controls (id, site, installed/expires, condition, coverage), patrol stamps, alarms (id, time, site, state, outcome), and `enablingTool`.
- Expose a control catalogue with costs, coverage, power need and persistence from the engine.
- Structured theft receipt with loss, account, factors and amounts.
- Duplicate-install refusal as a structured reason naming the existing control.
- Redaction: keep factor contributions and caps; hide internal random draw.

## Accessibility

- Deterrence is a number and a word, not only colour.
- The breakdown is a real list with each factor and contribution.
- Alarm events are announced and keyboard reachable.
- The catalogue is a table with headers and readable prices.
- Sound alarms are optional with a visual equivalent.
- `prefers-reduced-motion` keeps the meter update instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what each control does and what it costs.
- [ ] The deterrence meter has a readable breakdown before and after a purchase.
- [ ] A patrol visibly renews deterrence and expires after its window.
- [ ] An alarm has a real investigation outcome, not just a notice.
- [ ] A theft receipt credits the controls that reduced the loss.
- [ ] The same control cannot be installed twice or stack beyond the published cap.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Control pricing, coverage, caps and the deterrence formula are engine-owned.
- The theft-night loss path and its breakdown must be exposed in the journal or observation.
- Patrol recency and alarm outcomes need persisted state.
- Duplicate-install refusal and the deterrence cap are engine rules.
- Camera servicing and power come from the automation and power seams.
