# FarmBench individual-entity audit — NPC competitor `npc-hansen`

Audit prompt: `prompts/plan-prompt/competitor-01-npc-hansen.md`
Re-derived from current source on 2026-12-28. Prior report contents in this
folder were replaced; `prior/` and `probes/` (if present) were not touched.
No source, test, catalog, configuration or `lat.md/` file was modified.

## Recorded probe configuration (definition only; not run)

| Setting | Value |
|---|---|
| Seed | `npc-hansen-audit-01` |
| Ruleset | `standard` |
| Opening scenario | `standard` 365-day farm opening |
| Horizon | 365 days |
| Dispatch | public dispatcher (`invokeTool`) |

No fixed-seed dispatcher run was executed in this pass (no operator
authorization to probe). Every material claim below is labelled
`source-verified`, `committed-artifact`, or `historical`; none is
`runtime-probed`.

## Overall verdict

**Fully functional** — all four findings from the source-only audit were
implemented and verified after the original pass (see
[findings-and-fixes.md](findings-and-fixes.md) "Implementation status").

- **Technical support:** the catalog identity, live arena tick, shared elevator
  queue gating and NAV scoring adjustment are present, wired and now consistent
  across every contractor and NAV surface. NH-H1 (contradictory contractor
  capacity), NH-M1 (NAV authority split), NH-L1 (dead full-slot alert) and
  NH-L2 (no per-day room / next-free-day on `get_competitors`) are implemented
  and covered by `tests/unit/entity-readiness/npc-hansen-readiness.test.ts`.
- **Economic result:** source arithmetic and the regression suite confirm the
  arena occupancy adjustment is applied once to holding and forced NAV, and is
  neutral when `state.competitors` is absent. A fixed-seed 365-day live provider
  run was not executed (no operator authorization).

Original source-only audit verdict (pre-fix): **Partially functional**
(source-only). The evidence below is retained as the audit snapshot.

## Entity stages

| Stage | Result | Evidence class |
|---|---|---|
| [1. Catalog identity](stage-01-catalog-identity.md) | Pass (source) | `source-verified` |
| [2. Live arena](stage-02-live-arena.md) | Pass (source), 1 Low alert defect | `source-verified` |
| [3. Public view vs real slots](stage-03-public-view-slots.md) | Pass (source), 1 High, 1 Low | `source-verified` |
| [4. Scoring effect](stage-04-scoring-effect.md) | Partial: lever live, NAV authority split (Medium) | `source-verified` |
| [5. Reachability](stage-05-reachability.md) | Pass (source), Low scope caveat | `source-verified` |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Summary:

| Id | Severity | Finding |
|---|---|---|
| NH-H1 | High | `get_shared_market` publishes two different `remainingCapacityPct` values for the same service/week (top-level `contractorCapacity` omits the NPC arena share). |
| NH-M1 | Medium | The pooled-occupancy NAV adjustment is applied in `scoreFarmRun`/`navFor`/`get_nav_breakdown` but not in `computeNav`-based NAV surfaces (`navSnapshot`, credit/covenant, terminal settlement payout). |
| NH-L1 | Low | The "elevator slot fully booked" alert is unreachable because pooled NPC `bookedUnits` is capped below `capacityUnits` by the farm reservation. |
| NH-L2 | Low | `get_competitors` is read-only and cannot name a refusal; the `SLOT_FULL` recovery path lives on `schedule_delivery` / `haul_load` only. |

Historical finding IDs NH-01 … NH-05 (from the pre-remediation reports) were
used only as hints and are not treated as establishing current status. The
previously reported "unexported symbol" findings are dismissed: `get_competitors`
is a registry tool name (not an exported function) and `elevatorSlots` is
intentionally module-private.

## Method

- Read the design docs directly: `lat.md/events-markets.md`,
  `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`,
  `lat.md/enterprise-economics.md`, `lat.md/runner-scripts.md`,
  `lat.md/scoring.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, plus root `README.md`
  and `CHANGELOG.md`. The `plans/` and `deferred/` trees were not consulted.
- Traced each stage from `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` /
  `validateToolArgs` → `invokeTool` → handler → engine helper → tick system →
  persisted state / invariants → observation / alert → NAV settlement.
- Evidence classes: all checks are `source-verified` unless explicitly labelled
  `committed-artifact` (existing test files, read but not executed) or
  `historical` (prior report ids). No `runtime-probed` claims were made.

## Report contents

- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-live-arena.md](stage-02-live-arena.md)
- [stage-03-public-view-slots.md](stage-03-public-view-slots.md)
- [stage-04-scoring-effect.md](stage-04-scoring-effect.md)
- [stage-05-reachability.md](stage-05-reachability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
