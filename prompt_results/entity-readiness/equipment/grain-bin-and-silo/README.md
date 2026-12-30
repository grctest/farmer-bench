# Grain bin (hopper) / silo — individual-entity readiness audit

Static, source-first audit of the fixed grain-storage complex (`grain_bin_hopper`,
`grain_bin`, `silo`) for `prompts/plan-prompt/equipment-33-grain-bin-and-silo.md`.
Re-derived from the current tree on 2026-12-29. No source, test, catalog or
`lat.md/` file was modified.

## Overall verdict

**Partially functional**

- **Technical support — Partially functional.** The hopper-bin half of the
  complex is wired end to end: persisted structure identity, capacity, prep
  freshness/multipliers, wet-holding clocks, Night shrink, silo-heating
  predicate, storm/flood damage, failed`grain_bin` spoilage, bin-entry safety
  gates, grade aging, condition-priced sale and NAV all have live callers.
  The **silo** half is not a storage structure at all — only an
  `InfrastructureAssetState` — so no grain can be stored in it and its failure
  state is inert. The fill/draw work-order vocabulary is declared but inert,
  and structures have no auction outlet.
- **Economic result — not re-probed.** No fixed-seed dispatcher run was
  executed, so no claim is made about storage profitability. Rotation,
  shrink, prep cost, fee haircuts and condition loss are traced from source
  only.

## Persona record (fixed for this pass)

| Field | Value |
|---|---|
| Seed | `farmbench` (published default, `drying.ts#aerateGrainLot` fallback) |
| Ruleset | `standard` |
| Opening scenario | `standard` (`engine/scenario.ts#buildStartingState`) |
| Horizon | 365 crop days, 4 phases/day = 1,460 ticks (no year boundary crossed in-run) |
| Opening asset | `grain_bin_hopper`: 1,000 bu, condition 70, 800,000¢ resale; linked `grain_bin` asset; separate `silo` asset |
| Runtime probe | **not performed** (no operator authorization) |

## Evidence classes used

- `source-verified` — read from the current `src/` and `lat.md/` tree.
- `committed-artifact` — not relied on for current status; existing tests were
  not executed and are not treated as proof.
- `runtime-probed` — none. No `runtime-probed` claim appears in this report.
- `historical` — prior findings noted only where they explain why a claim was
  re-checked.

## Report contents

- [verification.md](verification.md) — anchor table, cited files, doc anchors
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-capability-compatibility.md](02-capability-compatibility.md)
- [03-best-worst-conditions.md](03-best-worst-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity.md](05-operation-capacity.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-cold-storm-exposure.md](08-winter-cold-storm-exposure.md)
- [09-interaction-crops-livestock-storage.md](09-interaction-crops-livestock-storage.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Headline gaps

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | `silo` is an infrastructure asset only — no `StructureState`, no stored-grain path |
| F-02 | High | A failed `silo` asset raises no spoilage anywhere (no structure links to it) |
| F-03 | Medium | `store_grain` / `draw_grain` work-order vocabulary is declared but has no creator or settler |
| F-04 | Medium | Opening structures cannot be repaired until a `construct` work order completes first |
| F-05 | Medium | Silo-heating temperature falls back to a fixed 25 °C, not the lot's/weather's reading |
| F-06 | Medium | Published 800,000¢ resale is a gross anchor; cash realisation nets 3% + 15,000¢ |
| F-07 | Medium | Structures have no auction outlet; `auctionRealisedGrossCents` is machinery-only |

## Method

Start at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, follow
`providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` /
`validateToolArgs` / `normalizeToolArgKeys` / `invokeTool`, then handler → engine
mutation → scheduler/Night → observation → ledger/scoring → invariants. Every
named helper was searched for production callers (tests excluded).
