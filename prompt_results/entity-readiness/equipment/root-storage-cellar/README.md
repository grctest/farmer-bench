# Root-cellar manager — FarmBench individual-entity audit

Static, source-first audit for `prompts/plan-prompt/equipment-34-root-storage-cellar.md`, re-derived from the current tree on 2026-12-29.

## Verdict

**Functional (findings implemented; economic result not probed)**

- **Technical support:** Functional. All 12 findings in this audit are implemented in `src/` and covered by targeted tests (`tests/unit/entity-readiness/equipment-root-storage-cellar-impl.test.ts`, plus the existing root-cellar suite). The root store is created, priced, gated by capacity and serviceability, decayed at Night from a state-derived cellar climate and cure phase, regraded, sold through the shared settlement path and carried into NAV.
- **Economic result:** Not verified. No fixed-seed dispatcher probe was run in this pass. Source arithmetic only: `rootStoreBuildQuoteCents` prices a root store at `475 c/bu × 60 lb/bu equivalence` (~792 c per cwt of capacity) against a 1,200 c/cwt potato base price, which makes a single-season cellar marginal-to-negative at base quotes. This is an arithmetic observation, not a tested result.

## Scope and method

- Prompt: `equipment-34-root-storage-cellar.md` (ventilated root cellar `ROOT-STORAGE-n` / `ROOT-STORE-n`).
- Evidence classes used: **source-verified** for the audit; **runtime-probed** for the implementation regression tests listed below; no fixed seed/ruleset/opening/horizon full run was executed.
- Implemented fixes in `src/` (see findings-and-fixes.md "Implementation status"): derived cellar climate, cure band, failed-cellar intake gate and observation status, max-bounded holding window, cellaring clock, direct repair, cost-basis stamps, paid root loading, stored-only clamp protection, integer-safe tonne conversion, sub-zero frost exposure and sale-quote documentation.
- Tools re-derived from `src/farmbench/tools/registry.ts#providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `src/farmbench/runner/dispatcher.ts#invokeTool`, then handler → engine → Night → observation → ledger/scoring → invariants.

## Registration snapshot (source-verified registry introspection)

| Tool | Domain | Phases (M/A/E/N) | Visible |
|---|---|---|---|
| `build_root_storage` | operations | yes/yes/yes/no | yes |
| `store_root_crop` | storage | yes/yes/yes/no | yes |
| `configure_root_store` | storage | yes/yes/yes/no | yes |
| `manage_storage` (`protect_clamp`, `move`, …) | storage | yes/yes/yes/no | yes |
| `get_storage_status` | observe | yes/yes/yes/yes | yes |
| `sell_structure` | machinery | yes/yes/yes/no | yes |
| `repair_structure` | machinery | yes/yes/yes/no | yes |

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fix + positive/negative regression scenario
- [verification.md](verification.md) — symbol/schema checks, evidence classes, what was and was not probed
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

## Finding summary

| Id | Severity | Title |
|---|---|---|
| RC-01 | High | Caller-reported cellar temperature/RH/ventilation drives root decay |
| RC-02 | High | Potato cure (13–16 °C, 10–14 d) is metadata only; cure temperature is penalised as warm holding |
| RC-03 | High | Failed/low-condition cellar accepts new roots and is reported healthy |
| RC-04 | Medium | Catalog holding band collapsed to one midpoint day count |
| RC-05 | Medium | Root decay/holding clock starts at harvest, not cellar entry |
| RC-06 | Medium | Store repair only reachable through a once-per-year construct work order |
| RC-07 | Medium | Root-store build omits `costBasisCents`; sale books all proceeds as gain |
| RC-08 | Medium | No loading/draw work order or labour charge for root storage |
| RC-09 | Low | `protect_clamp` does not require the lot to be in a structure |
| RC-10 | Low | `t`→cwt conversion is fractional (not integer-safe) |
| RC-11 | Low | Frost loss only fires on an active `frost` event, not sub-zero nights |
| RC-12 | Low | `sell_structure` uses `structureResaleValueAtCondition`, not `auctionRealisedGrossCents` |

All 12 findings are **IMPLEMENTED** and regression-tested; see the "Implementation status" section of findings-and-fixes.md for files, evidence and commands.
