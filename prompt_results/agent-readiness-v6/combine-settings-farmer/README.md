# Combine-settings farmer — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** — machine condition, repair, calibration, fuel, work windows, harvest settlement and cracked-grain dockage are live and source-verified. The advertised per-order combine settings, header override and frost override are **silently dropped on the zoned harvest path**, which is the shipped default because every opening field carries zones; machine-level settings through `configure_machine` still reach settlement.
- **Economic viability: Not verifiable** — no fixed-seed combine-persona season was run; the published scripted reference is unprofitable on seeds 1–3 and does not represent this persona.

Runtime behavior was **NOT re-probed**. Claims are **source-verified**, **committed-artifact**, or **historical**.

## Recorded run parameters (no run executed)

| Parameter | Value |
|---|---|
| Seed | none executed (no probe authorized) |
| Ruleset | single mode `realism_v1` (the only shipped ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| Horizon | 365 days / one crop year |
| Persona | harvest-loss minimalist: tune concave/fan/speed/rotor/sieve, match header, avoid rocks and downtime, harvest inside work windows; no marketing, drying beyond field timing, or custom crews |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Functional in source |
| 2 Machine readiness | [02-machine-readiness.md](02-machine-readiness.md) | Functional in source (repair/calibration/fuel/shop live; cold start and breakdown priced) |
| 3 Settings | [03-settings.md](03-settings.md) | **Partial** — `harvest_field` settings are dropped on the live zoned path (V32-01, High) |
| 4 Header and rocks | [04-header-and-rocks.md](04-header-and-rocks.md) | Partial — whole-field header gate/pricing live; zoned path ignores `headerId`/`mismatchOverride` (V32-04, Medium) |
| 5 Timing | [05-timing.md](05-timing.md) | Functional in source (work windows, trafficability, frost gate, moisture/shatter, skill) |
| 6 Settlement | [06-settlement.md](06-settlement.md) | Functional in source (loss-adjusted lot, cracked dockage, grade, ledger, NAV) |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Shared plumbing traced: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
