# Chicken farmer (layers / broilers) — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (source-verified paths exist for buy→feed/water→collect→process→sell, but the registered-flock path and two chore paths are defective/misleading; see findings)
- **Economic viability: Not verifiable** (no fixed-seed chicken-only 365-day run was executed or exists as a committed persona artifact; the mixed reference driver is unprofitable on seeds 1–3)

Runtime behavior was **NOT re-probed** (operator constraint: no shell, tests, or live providers). Every claim below is **source-verified** (traced in current `src/farmbench/`), **committed-artifact** (dated repo artifact), or **historical** (prior finding ID preserved as a lead and re-verified). Source arithmetic is used only to prove impossibilities / expose margins, never to claim dispatcher success.

## Persona parameters (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `7` (fixed; no run executed) |
| Ruleset | single mode `realism_v1` — `src/farmbench/engine/run-config.ts#resolveRunConfig` hardcodes `rulesetId: 'realism_v1'`, 1 m zones/grid, `livestock.detail: 'individual'` |
| Opening scenario | shipped standard opening farm (`src/farmbench/engine/scenario.ts#buildStartingState`, `configId: 'standard'`): opening layer herd `H-001` (60 head, `daysSinceBirth: 126`, reserves 0) and 2,000 kg opening `layer-ration` (L-002) |
| Horizon | 365 days, one crop year |
| Enterprise | layers and/or broilers only; purchased feed/bedding allowed; no cows/bees/orchards/grain-for-sale |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Partial — discoverable, but registered-flock lay readout is misleading (CHK-V6-01) |
| 2 Acquisition | [02-acquisition.md](02-acquisition.md) | Partial — caps/minimums/reserves enforced; bought broilers arrive market-ready (CHK-V6-06) |
| 3 Setup (hatchery/layer program) | [03-setup.md](03-setup.md) | Partial — Night callers live; seeded-batch age bug nullifies 126 days (CHK-V6-01); tool drops batch plan (CHK-V6-03) |
| 4 Daily care | [04-daily-care.md](04-daily-care.md) | Partial — direct chores charge once/overtime; species chores bypass crew cap and diverge for unregistered flocks (CHK-V6-04/05) |
| 5 Health and breeding | [05-health-and-breeding.md](05-health-and-breeding.md) | Functional in source gates (withdrawal/quarantine/standstill live at every outlet) |
| 6 Production | [06-production.md](06-production.md) | Partial — unregistered accrual live; registered accrual is 0 for 126 d after registration (CHK-V6-01) |
| 7 Harvest and sale | [07-harvest-and-sale.md](07-harvest-and-sale.md) | Functional in source gates (unified `livestockSaleGate`; egg/dozen intact) |
| 8 Profit | [08-profit.md](08-profit.md) | Not verifiable — no persona margin evidence (CHK-V6-02) |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed positive/negative regressions (none executed)
- [verification.md](verification.md) — method, symbol-reality checks, historical ID re-verification (CHK-01/CHK-02), and what was not verified

## Scope notes

Shared plumbing traced for every stage: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (duplicate names throw at construction, no `placeholder: true` entries exist) → `#providerVisibleTools` / `#exportToolSchemas` → `#availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` → `src/farmbench/runner/tool-validation.ts#validateToolArgs` (+ `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`) → handler → engine → `src/farmbench/engine/tick.ts#runTick` (canonical system order, invariants every tick) → `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/engine/ledger.ts#postLedgerEntry` → `src/farmbench/engine/scoring.ts#scoreFarmRun`.
