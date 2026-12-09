# Fence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-05-fence.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Fence assets feed the engine's theft-exposure and pasture gates and can be inspected or repaired through Manual tools, but there is no fence card, pasture refusal banner or theft breakdown in the dashboard.

## What the prompt asks for

- A `Livestock and security` group with fence rows showing condition and due day, and a pinned banner when a pasture cannot be assigned.
- A fence card: id, condition bar, due day, overdue chip, `Serves: Pasture 2, Herd 4`, last inspected, theft-exposure chip.
- A pasture assignment sheet that re-checks the fence and refuses with a reason plus a `Fix fence` link.
- A repair sheet with crew/materials, days, cost, condition after and pastures reopened; a storm protection action.
- Receipts for a breakout (what happened, cost, recovery) and a theft (loss amount, deterrence breakdown including the fence's contribution, NAV effect).
- `Records > Infrastructure` and warnings for animals near a failed fence, storm, overdue and low condition.
- Mastery/progression hooks and an AI cockpit boundary watchlist.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fence row with condition/due | no | partial | no | No Livestock and security group; `get_infrastructure_status` returns condition/due text |
| Pasture refusal banner with `Fix fence` | no | no | no | `manage_pasture` is a guided chore (`action-catalog.ts`), but a refusal shows no fence id or fix link |
| Fence card with served pastures/herds | no | partial | no | Status tool has service factor/field gate; no pasture mapping card |
| Repair with materials preview | no | partial | no | `repair_infrastructure_asset` generic form |
| Breakout receipt | no | partial | no | Engine outcome would appear as tool text; no dedicated receipt |
| Theft receipt with deterrence breakdown | no | no | no | `farm-security.ts` computes factors; observation `security` is not projected; no receipt UI |
| Records > Infrastructure | no | partial | no | `RecordsDialog` asset id + kind + dueDay |
| AI boundary watchlist | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no fence card and `action-catalog.ts` has no fence verbs; pasture assignment is a guided chore but fence work is generic, and nothing links the two.
- `TurnContext` has no infrastructure, pasture, herd-assignment or security/deterrence projection; the theft factor is invisible.
- A refused pasture assignment returns a code and message but no `Fix fence` action or fence id link.
- `RecordsDialog` drops fence condition and failed state.
- Theft losses have no UI line that credits or blames fence condition.

## Proposed UX

- **Boundary group** in a Buildings & works card: fence rows with condition bar, due day, served pastures/herds and a theft-exposure chip (`Elevated`).
- **Pasture assignment sheet**: pasture, herd, capacity, fence status; when refused, a clear card `Pasture 2 cannot be assigned - north fence failed` with `Fix fence` and `Choose another pasture`.
- **Fence card**: condition bar, due day, overdue, served list, last inspected, theft chip with `Why?` breakdown (controls, patrol, failed fences, cap).
- **Repair sheet**: crew/materials, days, cost, condition after, `Restores: Pasture 2, Herd 4`; storm protect action with price.
- **Theft receipt**: loss amount, deterrence factors with each contribution, NAV effect and one line naming the fence factor.
- **Breakout receipt**: what happened, animals out, cost, steps (`Repair`, `Round up`, `Assign`, `Check predation`).
- **Primary flow**: (1) try to move a herd; (2) refusal names the fence; (3) open card; (4) inspect; (5) repair preview; (6) confirm; (7) assignment succeeds; (8) theft chip improves.

## Data and server needs

- Add a `boundary` projection: fences with condition/due/failed, served pasture/herd ids, and a theft-exposure object (factor, controls, patrol recency, failed fences, cap).
- Add structured pasture-refusal reasons (`code`, pastureId, fenceId, enablingTool).
- Expose breakout and theft outcomes as structured journal entries with amounts and factor contributions.
- Include asset condition/failed in record details.
- Redaction: keep factor contributions; hide internal random draws.

## Accessibility

- Condition is a number and word, not only colour.
- The refusal banner is keyboard reachable and announced.
- Pasture lists have text alternatives.
- Amounts and days use units and separators.
- `prefers-reduced-motion` keeps the state update.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a failed fence affects animals and theft risk.
- [ ] A pasture refusal names the fence and offers a fix.
- [ ] Repair visibly restores containment and improves exposure.
- [ ] The 140-day inspection clock and condition are visible.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Pasture-assignment refusal and theft uplift from fence condition are engine-owned.
- The asset list must be visible in the observation projection.
- Breakout and predation outcomes need engine state and a recovery path.
- Storm damage and NAV pricing come from one authority.
- The 140-day clock and inspection risk are engine rules.
