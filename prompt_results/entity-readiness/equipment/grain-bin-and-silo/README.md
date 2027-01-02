# Grain bin (hopper) / silo — individual-entity readiness audit

Static, source-first audit of the fixed grain-storage complex (`grain_bin_hopper`,
`grain_bin`, `silo`) for `prompts/plan-prompt/equipment-33-grain-bin-and-silo.md`.
Re-derived from the current tree on 2026-12-29. The original audit did not
modify source; a remediation pass on 2027-01-02 implemented every flagged
finding (see [findings-and-fixes.md](findings-and-fixes.md) §Implementation
status).

## Overall verdict

**Fully functional for technical support — economic viability not re-probed.**

- **Technical support — Fully functional.** The hopper bin **and** the silo are
  now bushel storage structures: `silo` is a persisted `StructureState`
  (2,000 bu, condition 70, 1,600,000 c) linked to the opening `silo`
  infrastructure asset, accepted by `store_grain`, built by `build_structure`,
  and priced by `failedStorageSpoilageFactor` when its asset fails. Persisted
  structure identity, capacity, prep freshness/multipliers, wet-holding clocks,
  Night shrink, silo-heating predicate (persisted lot temperature, 20 °C
  published provisional fallback), storm/flood damage, bin-entry safety gates,
  grade aging, condition-priced sale with a published net realisation, and NAV
  all have live callers. Opening structures are repairable through the bounded
  basis-priced `repair_structure` path without a prior construct order. The
  fill/draw work-order vocabulary is registered but refused as a generic work
  order with `enablingTool: manage_storage`; a capacity block is
  `queued: false` with `enablingTool: build_structure`. `sell_structure` is the
  documented single structure outlet (there is no structure auction ring).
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

## Headline gaps (audit snapshot) and remediation status

| Id | Severity | Summary | Status (2027-01-02) |
|---|---|---|---|
| F-01 | High | `silo` is an infrastructure asset only — no `StructureState`, no stored-grain path | Implemented and verified |
| F-02 | High | A failed `silo` asset raises no spoilage anywhere (no structure links to it) | Implemented and verified |
| F-03 | Medium | `store_grain` / `draw_grain` work-order vocabulary is declared but has no creator or settler | Implemented and verified (explicit non-executable refusal → `manage_storage`) |
| F-04 | Medium | Opening structures cannot be repaired until a `construct` work order completes first | Implemented and verified |
| F-05 | Medium | Silo-heating temperature falls back to a fixed 25 °C, not the lot's/weather's reading | Implemented and verified (persisted reading; 20 °C published provisional) |
| F-06 | Medium | Published 800,000¢ resale is a gross anchor; cash realisation nets 3% + 15,000¢ | Implemented and verified (`estimatedProceedsCents`) |
| F-07 | Medium | Structures have no auction outlet; `auctionRealisedGrossCents` is machinery-only | Implemented and verified (documented single outlet) |
| F-08 | Low | `STRUCTURES` module-private; `repairStructureToolEntries` filter has no production caller | Implemented and verified (`STRUCTURES` exported) |
| F-09 | Low | Night mixing share is largely pre-empted by the 2-pt store/move gate | Implemented and verified (documented gate-then-price ordering) |
| F-10 | Low | Dead silo-heating helpers | Implemented and verified (`siloHeatingRiskLots` called from the Night event pass) |

No finding remains open or blocked. Golden hash artifacts that depend on the
opening state (`tests/golden/canary-hashes.ts`) are stale because the opening
scenario now includes the `silo` structure; they were not regenerated (see
findings-and-fixes.md §Implementation status).

## Method

Start at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, follow
`providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` /
`validateToolArgs` / `normalizeToolArgKeys` / `invokeTool`, then handler → engine
mutation → scheduler/Night → observation → ledger/scoring → invariants. Every
named helper was searched for production callers (tests excluded).
