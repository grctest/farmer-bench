# Grain dry-down and moisture farmer — FarmBench agent-readiness v6 audit

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** — the moisture loop is source-complete from humidity-aware field drydown through harvest lot creation, drying/aeration, Night wet-holding/shrink/heating, and moisture-graded sale parity at every grain outlet. Two recovery/durability seams are broken: a broken dryer names an unregistered `repair_dryer` tool while the real `serviceDryer` helper has no caller, and the persisted dryer fuel tank is gated but never debited. The dryer target/window arguments are handler-read but absent from the shared fallback key vocabulary.
- **Economic viability: Not verifiable** — no fixed-seed moisture-persona season was run; the published scripted reference is unprofitable on seeds 1–3 and does not represent this persona.

Runtime behavior was **NOT re-probed**. Claims are **source-verified**, **committed-artifact**, or **historical** (re-derived, not trusted).

## Recorded run parameters (no run executed)

| Parameter | Value |
|---|---|
| Seed | none executed (no probe authorized); any future probe must record its fixed seed explicitly |
| Ruleset | single mode `realism_v1` (the only shipped ruleset) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| Horizon | 365 days / one crop year |
| Persona | moisture manager: time cutting by field moisture, dry within dryer throughput/fuel, aerate to equilibrium, sell before mycotoxin/shatter bites; no contracts, hedging, or processing |

## Index

| Stage | Document | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Functional in source (field/lot moisture, humidity, wet clocks, safe-storage thresholds all distinguishable) |
| 2 Cut timing | [02-cut-timing.md](02-cut-timing.md) | Functional in source (persisted weather/stand drive moisture; no caller override on settlement) |
| 3 Drying | [03-drying.md](03-drying.md) | Partial (capacity cap and partial-fill disclosure live; dryer fuel never metered, dry-bean 35 °C ceiling not enforced, broken-dryer recovery dead) |
| 4 Aeration and equilibrium | [04-aeration.md](04-aeration.md) | Functional in source, with one dead helper (`resolveAerationHumidity`); caller air overrides ignored |
| 5 Wet-grain risk | [05-wet-grain-risk.md](05-wet-grain-risk.md) | Functional in source (wet clocks, mycotoxin index, silo heating, bin prep/mixing, co-storage stamp, single Night shrink post) |
| 6 Sale | [06-sale.md](06-sale.md) | Functional in source (one effective grade/refusal gate; paid drying fee credited; elevator and spot parity) |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable — no moisture-persona margin; reference seeds 1–3 unprofitable |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Shared plumbing traced for every stage: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → `createMarketSystem`/scheduler Night → observation/alert → ledger/NAV → `assertStateInvariants`.
