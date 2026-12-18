# Stage 4 - Alternative paths

**Question:** when a capability is blocked, does readiness name a usable
alternative tool rather than a dead end?

**Verdict: BROKEN.** The alternative fields exist on three readiness shapes but
no engine writer fills them; the agent learns the alternative only by failing a
call (H3, H4).

## Design-doc expectations

- The prompt's lens: readiness must name "the tool or capability needed to
  satisfy it, including alternatives when a capability is blocked".
- `lat.md/tools.md` (Tool contracts and perception): `noticeEnablingTool`
  normalises hints so a text-only agent never follows a phantom tool.
- `lat.md/community-welfare.md#Animal care` and `lat.md/livestock.md#Herds`
  describe care as an actionable read, not a status label.

## Evidence

### Declared but never produced

| Shape | Declaration | Producer |
|---|---|---|
| `HerdCareObservation.blockedCapabilities`/`alternatives` | observe.ts:1944-1945 | none |
| `CrewReadinessObservation.blockedCapabilities`/`alternatives` | observe.ts:1815-1816 | none |
| `Observation.owner.blockedCapabilities`/`alternatives` | observe.ts:3359-3360 | none |

A search of `src/farmbench` finds only those declarations (plus unrelated locals
in `elevator.ts` and `info-network.ts`). The UI reads them and always gets empty
arrays: `src/_astro/src/game/herd-plan.ts:133-134`,
`src/_astro/src/game/crew-plan.ts:1021-1022`.

### Where the real alternatives live (only after failure)

`husbandry_task` (`src/farmbench/tools/registry/animal-care.ts`):

| Blocker | Published alternative | Lines |
|---|---|---|
| water source outage | `manage_water_ops` (`WATER_EMPTY`) | 405-421 |
| missing/failed water system | `repair_infrastructure_asset` (`PREREQUISITE`) | 422-443 |
| unqualified/unavailable operator | `hire_worker` or `manage_workforce` | 444-495 |
| no crew hours left in phase | `assign_task` | 496-535 |
| no kg ration lot | `order_input` | 563-583 |
| insufficient cash | `borrow_operating_line` | 555-562 |

`manage_livestock` water mirrors the same water blockers and adds
`waterAction: 'repair'` as a hint (registry-livestock.ts:2125-2150).

### Named tool versus surfaced tool

`HerdCareObservation.enablingTool` is `husbandry_task` (observe-views.ts:4815),
but `prompt.ts#visibleToolNames` front-loads `manage_livestock` for a due herd
(prompt.ts:350-352). That is the opposite mapping from the doc claim
(`lat.md/providers.md` line 81).

## What works

- Once a refusal happens, the handler names a concrete alternative and, in the
  water case, a second working route (`manage_livestock waterAction: 'repair'`).
- `noticeEnablingTool` validates mapped notice tools against the live registry.

## What is broken or missing

- No readiness row ever carries a blocked capability or alternative; the fields
  are dead on herd, crew and owner.
- The named tool is not the promoted tool, and alternatives such as
  `order_input`, `manage_water_ops`, `repair_infrastructure_asset`, `hire_worker`
  or `assign_task` are invisible until the agent has already spent a round on a
  failing call.
- Owner load is disclosed as fatigue/stress/hours, but any owner capability block
  and its alternative are not: `status`, `unavailable`, `recoveryDaysRemaining`,
  `coverageHint`, `blockedCapabilities` and `alternatives` are declared on the
  owner view (observe.ts:3352-3360) and never populated.

## Fix

Extract the predicates behind each refusal into an engine module (e.g.
`careBlockersFor(state, herd)` returning `{code, enablingTool, alternatives,
required}`), consume it in both `husbandry_task` and `herdCare`/
`crewReadiness`/`owner`, and publish the results on the readiness rows. See
[findings-and-fixes.md](findings-and-fixes.md) H3, H4.
