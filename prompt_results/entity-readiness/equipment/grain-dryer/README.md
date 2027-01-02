# The grain-dryer operator (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/equipment-35-grain-dryer.md`.
Re-derived from current source on 2026-12-29. Source-only: no fixed-seed dispatcher
probe was run (runtime probe optional, not authorized).

## Verdict (post-implementation, 2026-01-02)

**Functional and enforced.** All thirteen original findings (GD-01..GD-13) are
implemented and verified by targeted regression tests:
`manage_storage action=build_dryer` and `action=sell_dryer` acquire and dispose
of the persisted dryer at a priced basis (with `equipment` ledger postings and
NAV inclusion); `set_drying_temp`/`refuel_dryer` refuse without an acquired
asset and name `build_dryer`; running hours wear the dryer with a seeded
breakdown, `repair_dryer` restores it once for 15,000 c and a
`storage:dryer_condition` alert warns before failure; storm and flood exposure
reach the dryer with flood protection; a manual or Night batch charges owner
hours; heat damage above the crop ceiling is reachable through the explicit
`overCeiling` opt-in already wired in `set_drying_temp`; the 0.018–0.022
gal/bu/point calibration band and its midpoint provenance are published by
`get_storage_status`, `estimate` and dry-batch payloads; accumulated
wet-holding mycotoxin risk survives drying via a persisted snapshot; overflow
and estimate payloads quote the commercial drying alternative; the dryer
controller scale gate is 40 acres; and the invariant bounds an engine-acquired
dryer's fuel rate to the calibrated litres band.

See `findings-and-fixes.md` "Implementation status (2026-01-02)" for files,
symbols and test evidence per finding.

### Original audit verdict (2026-12-29, preserved)

**Partially functional** — the synchronous `manage_storage action=dry_batch` loop,
the calibrated 0.02 gal/bu/point fuel meter, the 500 bu/h capacity ceiling, the
destination gate, the wet-holding clock, the aeration equilibrium and the Night
`grain_dryer_controller` effect are live and wired. The dryer fixed asset itself
has no acquisition, disposal/NAV, wear, service or repair caller, heat damage
above 60 °C is unreachable through any public tool because the setpoint writer
clamps at the ceiling, and the 0.018–0.022 calibration band is not disclosed.

- **Technical support:** partial — core dry-batch loop, storage handoff, wet
  holding, aeration and automation are source-verified; acquisition, disposal,
  NAV, wear/breakdown/service/repair and the overheat path are not wired.
- **Economic result:** not re-probed. The source arithmetic is reconcilable but
  no fixed-seed 365-day run (or second season) was executed.

Evidence config used for all source-derived arithmetic (not executed):
seed `equipment-grain-dryer`, ruleset `standard` (default catalog options),
opening scenario `buildStartingState(catalog)` (one 40 ac field `F-001`, no
`state.dryer`, no `state.dryingBatches`), horizon 365 days (year 0, days 1–365).

## Evidence classes

- `source-verified` — read and traced in the current tree.
- `committed-artifact` — none relied on for current status.
- `runtime-probed` — none; a dispatcher probe was not executed.
- `historical` — prior report findings only cited when they still reproduce in
  current source.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Stage outcomes

| Stage | Outcome |
|---|---|
| 01 identity / catalog / acquisition | Partially functional |
| 02 capability / compatibility | Functional (core gates) |
| 03 best and worst conditions | Partially functional |
| 04 settings and calibration | Partially functional |
| 05 operation and capacity | Partially functional |
| 06 wear / service / breakdown | Not functional |
| 07 repair and parts | Not functional |
| 08 winter / cold / storm | Partially functional |
| 09 crop / livestock / storage interaction | Mostly functional (mycotoxin erasure) |
| 10 resale / auction / NAV | Not functional |
| 11 failure modes and recovery | Partially functional |
| 12 profit / invariants / repeatability | Partially functional (unprobed) |

## Method

- Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), `README.md` and `CHANGELOG.md` first; treated
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `lat.md/tool-domains.md` as the implementation map.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `invokeTool` → handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants, for the dryer.
- Every symbol is cited as `src/...ts#symbol` and re-read in this pass.
