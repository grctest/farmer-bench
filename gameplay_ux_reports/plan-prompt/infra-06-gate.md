# Gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-06-gate.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Gates are engine infrastructure assets and theft exposure already reads failed perimeter assets, but the dashboard has no gate card, access list or theft-factor explanation.

## What the prompt asks for

- A `Livestock and security` group with gate rows showing condition and due day, and a banner on the affected field/yard when a gate fails.
- A gate card: id, condition, due day, status, `Serves: Yard, Field 2, Pasture 1`, last inspected, security chip.
- An access list where each entry is `open`, `locked` or `blocked` with a reason.
- A repair sheet with cost, days, condition after and access restored.
- A theft warning that shows `Gate contributed +X%` and a `Fix gate` link.
- A `Lock or unlock` action within the game's rules, storm protection and inspection scheduling.
- Receipts for inspection, failure, storm, repair and NAV.
- An AI cockpit boundary watchlist with the model's repair and security effect.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gate row with condition/due | no | partial | no | No group; `get_infrastructure_status` text only |
| Failed-gate banner on field/yard | partial | partial | no | `INFRASTRUCTURE_FAILED` alert in journal; Manual `AlertList` shows repair chip |
| Gate card with served entries | no | partial | no | Status tool field gate; no yard/pasture mapping card |
| Access list open/locked/blocked | no | no | no | No access projection; lock/unlock not a guided action |
| Repair preview | no | partial | no | `repair_infrastructure_asset` generic form |
| Theft warning with gate contribution | no | no | no | `theftExposureFactor` engine-side; `security` observation not projected |
| Lock/unlock | no | partial | no | Only through generic tools if available |
| Records > Infrastructure | no | partial | no | `RecordsDialog` asset id + kind + dueDay |
| AI boundary watchlist | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no gate row, access list or security chip; `action-catalog.ts` has no gate verbs.
- `TurnContext` does not project gate condition, served entries or the theft-exposure breakdown.
- A failed gate produces a generic alert; the field/yard consequence and access state are not shown.
- There is no lock/unlock control with a confirmation and rule explanation.
- Theft losses cannot be attributed to the gate in the UI.

## Proposed UX

- **Boundary group**: gate rows `Gate G-2 · condition 34% · inspect in 2 days · Yard, Field 2`, with status and a security chip.
- **Gate card**: condition bar, due day, served entries with `open`/`locked`/`blocked` and a reason each, last inspected, theft chip with `Why?` breakdown.
- **Access list**: one row per entry, a word state and reason; `Lock`/`Unlock` with a confirm that explains the rule.
- **Repair sheet**: cost, days, condition after, access restored; storm protection action.
- **Theft warning card**: when a theft risk is elevated, show factors `Gate +X%`, `No patrol`, `Cameras 0` and `Fix gate` / `Run patrol`.
- **Primary flow**: (1) theft warning or blocked field; (2) open gate card; (3) inspect; (4) repair preview; (5) confirm; (6) access restored and exposure down; (7) receipt and NAV line.

## Data and server needs

- Add a `boundary` projection: gates with condition/due/failed, served entries with access state and reason, theft-exposure factor and contributions.
- Expose lock/unlock as a real engine action or mark it unavailable; the UI must not fake it.
- Structured theft receipt with factor contributions and amounts.
- Include asset condition/failed in record details and alert enabling tools in the Guided journal.
- Redaction: keep contributions and caps; hide random draw internals.

## Accessibility

- Open/locked/blocked are words plus icons.
- The access list is a real list with reasons.
- Keyboard path and focus return through lock/repair dialogs.
- Money and condition use units and separators.
- `prefers-reduced-motion` keeps the state readable.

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

- Access gating and theft uplift from gate condition are engine-owned.
- The asset list must be exposed in the observation projection.
- Theft-night loss and its deterrence breakdown must be readable.
- Storm damage and NAV pricing come from the engine.
- The 140-day clock and inspection risk are engine rules.
