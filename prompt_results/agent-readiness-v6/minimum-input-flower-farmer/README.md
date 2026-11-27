# Minimum-input flower farmer (low-cost cut-stem min/max) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** A shoestring cut-flower strategy cannot be instantiated: there is no flower crop id, no low-input flower preset, no stem/bunch unit, and no no-cooler holding state. The generic cost levers that do exist (cheap seed, direct seeding, withheld spray/fertilizer, hand labor, graded-lot shelf life, direct premium) reach real engine state, but a source-first trace stops at catalog crops and produce lots the agent cannot name as flowers. No runtime success or min/max margin is claimed.

- **Technical support:** Not functional. No flower crop or low-input flower path; see Critical MF-01…MF-05.
- **Economic viability:** Not verifiable. No fixed-seed low-input flower run executed; the committed whole-farm baseline is unprofitable on seed 1 (`README.md:3`, committed-artifact) and is not a flower comparator.

## Scope

`prompts/93-minimum-input-flower-farmer.md` §3 stages 1–8: orientation, cheap establishment, no-spray/no-fert tending, hand cutting, lean grading, frugal holding, low-price direct sale and margin comparison, profit and repeatability. Greenhouse climate, irrigation capital, premium contracts and herd tech trees out of scope except as cost baselines. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`), default opening, 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md` read before current `src/`; prior audits consulted only as leads afterwards. Chain: `TOOL_REGISTRY` → schema/alias fallback → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**; no authorized probe.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 5 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Cheap establishment | Not functional | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) |
| 3 No-spray / no-fert tending | Partially functional | [stage-3-no-spray-no-fert-tending.md](stage-3-no-spray-no-fert-tending.md) |
| 4 Hand cutting | Not functional | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) |
| 5 Lean grading | Not functional | [stage-5-lean-grading.md](stage-5-lean-grading.md) |
| 6 Frugal holding | Partially functional | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) |
| 7 Low-price direct sale and margin | Not functional | [stage-7-low-price-direct-sale-and-margin.md](stage-7-low-price-direct-sale-and-margin.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **MF-01 (Critical):** no flower crop id or low-input flower preset (`schemas.ts#CROP_IDS:43`).
2. **MF-02 (Critical):** no stem/bunch unit — no way to hold or sell cut stems (`storage-state.ts#InventoryLotState:39`).
3. **MF-03 (Critical):** no hand-cut path — labor capacity exists but cannot be bound to a cut (`labor-system.ts#createLaborSystem:719`).
4. **MF-04 (Critical):** no lean/no-cooler flower holding state; graded shelf life is generic (`postharvest.ts:136`).
5. **MF-05 (Critical):** no florist/farm-stand channel for a flower lot (`markets.json#channels:3`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
