# The TMR mixer wagon (FarmBench individual-entity audit)

Static audit of `prompts/plan-prompt/equipment-11-tmr-mixer.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Partially functional** — the catalog identity, acquisition/lease, the four-component mix/ration/completeness seam, feeding, milk top-dress, service, repair, lay-up, resale and auction paths exist and are wired. The core loop still has a blocking dead-end: the wagon's virtual tank cannot be refuelled, so the mix loop permanently stops at the 5 L reserve (TMR-F01). Several advertised gates are caller-declared rather than state-derived (pad/feed conditions, TMR-F02) and two condition consequences (breakdown rolls, work-rate slowdown) never reach the mix path (TMR-F05).

- **Technical support: Partially supported.** 39/39 named source anchors resolve. The end-to-end mix → ration → feed → milk → cash loop exists in source, but the fuel loop dead-ends and the worst-condition / breakdown / cold-start mechanics are incomplete or advisory-only.
- **Economic viability: Not verified.** No fixed-seed 365-day dispatcher probe was executed (not authorized). Source arithmetic alone cannot prove this entity profitable.

## Audit parameters (recorded, not probed)

- Seed: not exercised (probe requires explicit operator authorization).
- Ruleset/detail: `realism_v1` / individual (the single fixed mode in `resolveRunConfig`).
- Opening scenario: `standard`, horizon 365 days (four phases per day).
- Evidence classes: `source-verified` for every claim below; no `runtime-probed` claims; no `committed-artifact` claims were needed.

## Evidence summary

| Check | Result |
|---|---|
| Named source symbol anchors | 39 checked, 39 resolved |
| Catalog row `tmr_mixer` | exactly 1 entry; 3,500,000 / 1,800,000 / 78,000 c; 7-day lead; `construct` |
| Public tool `mix_tmr` | registered once, closed schema, livestock + phase gated, provider-visible |
| Ration → milk loop | `evaluateRation` → `herdDiscipline` → `productUnitsPerHead` → `dairyTankTick`/collect |
| Fuel loop | server-side refuel refuses the wagon (TMR-F01, High) |
| Runtime probe | not performed |

## Stage documents

- [01 — Identity, catalog and acquisition](01-identity-catalog-acquisition.md)
- [02 — Work enabled and compatibility](02-work-enabled-compatibility.md)
- [03 — Best and worst yard conditions](03-field-conditions.md)
- [04 — Settings, ration formulation and calibration](04-settings-calibration.md)
- [05 — Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md)
- [06 — Wear, service and breakdown](06-wear-service-breakdown.md)
- [07 — Repair and parts](07-repair-parts.md)
- [08 — Winter lay-up and cold start](08-winter-layup-cold-start.md)
- [09 — Interaction with the dairy enterprise](09-enterprise-interaction.md)
- [10 — Resale, auction and NAV](10-resale-auction-nav.md)
- [11 — Failure modes and recovery](11-failure-modes-recovery.md)
- [12 — Profit, invariants and repeatability](12-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Method

- Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the two very large UI docs were read for scope only).
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
- Did not run `bun test`, the full check chain, or any live model provider.
- `prior/` and `probes/` were left untouched (neither exists in this folder).
