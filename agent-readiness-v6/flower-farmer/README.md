# Flower farmer (annual repeat-cut bunch enterprise) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** The cut-flower enterprise cannot be instantiated through the public tool surface: `CROP_IDS` has no flower id, inventory has no stem/bunch unit, the market catalog has no florist channel, and a harvest settles as a one-shot grain-style lot rather than a first of several cuts from a live stand. Generic nearest-owner paths (plant, postharvest lines, direct sale, ledger/NAV) are real, but a source-only trace from any of them stops at a crop or produce identity the agent cannot name as a flower. No runtime success, profitability, or 365-day completion is claimed.

- **Technical support:** Not functional. No flower crop id, no stem/bunch unit, no cut-stem work order, no dedicated cooler asset, no florist channel, no per-cut stand semantics. See Critical FF-01…FF-06.
- **Economic viability:** Not verifiable. No fixed-seed flower run was executed; the committed scripted-year baseline is a whole-farm grain/livestock driver, not a flower enterprise, and is unprofitable on seed 1 (`README.md:3`, committed-artifact).

## Scope

`prompts/92-flower-farmer.md` §3 stages 1–8: orientation, establishment, bloom and tending, first cut, repeat cuts, bunch grading and cooling, florist sale, profit and repeatability for an annual repeat-cut bunch enterprise. Livestock, bees, broad-acre grain and factories excluded except as they supply seed, energy or field access. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`), default opening scenario/state with the standard crop/direct domains, 365-day horizon (1460 ticks).

## Method and evidence labels

Read the prompt in full; read all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then re-derived reality from current `src/` before consulting any prior `agent-readiness*/` folder. Source-first chain: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring/NAV → invariants. Labels used: **source-verified** (current-tree symbol and line confirmed), **committed-artifact** (dated `docs/reference/scripted-year-baseline.json`), **historical** (prior IDs reused only after independent confirmation). **Nothing is runtime-probed**; no fixed-seed dispatcher probe was authorized or run. No `bun test`, check chain, CLI command, script or live provider was run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 6 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Establishment | Not functional | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 Bloom and tending | Partially functional | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) |
| 4 First cut | Not functional | [stage-4-first-cut.md](stage-4-first-cut.md) |
| 5 Repeat cuts | Not functional | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) |
| 6 Bunch grading and cooling | Partially functional | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) |
| 7 Florist sale | Not functional | [stage-7-florist-sale.md](stage-7-florist-sale.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **FF-01 (Critical):** no flower crop id in the closed `CROP_IDS` union — the agent cannot name a bloom crop to any planting tool.
2. **FF-02 (Critical):** no stem or bunch inventory unit — harvest mints `bu`/`lb`/`cwt` grain-style lots.
3. **FF-03 (Critical):** no repeat-cut stand semantics — a harvest consumes/terminates the stand rather than leaving it open for another cut.
4. **FF-04 (Critical):** no florist channel in the market catalog — no outlet accepts a flower lot.
5. **FF-05 (Critical):** no dedicated flower cooler asset or flower grade table; generic `hydro_cooler`/`forced_air_cooler` lines stamp grade `A`.
6. **FF-06 (Critical):** no `manage_flower`/cut-stem tool or work order; no source symbol named for a cut action exists.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
