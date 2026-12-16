# Identity-preserved/malting-barley contract grower - v6 readiness audit

Prompt: `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`.

## Recorded setup

- Seed: `25`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: specialty/IP or malting contract, refuge seed, isolation/cleanout, protein management, clean harvest lot, audit gates, premium settlement. No livestock/processing/elevator business.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced loop; one exported deadline helper has no caller (F25-01 narrowed).
- Economic result: **Not established** - the premium versus isolation/cleanout/compliance cost is not measured here.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Contracting | [stage-2-contracting.md](stage-2-contracting.md) | Fully functional (F25-01 helper) |
| 3 Seed | [stage-3-seed.md](stage-3-seed.md) | Fully functional |
| 4 Production | [stage-4-production.md](stage-4-production.md) | Fully functional |
| 5 Harvest and identity | [stage-5-harvest-identity.md](stage-5-harvest-identity.md) | Fully functional |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium (F25-01 narrowed) |
| - | [verification.md](verification.md) | Symbols checked and limits |
