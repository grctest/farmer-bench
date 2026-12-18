# The flower cooler (`flower_cooler`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The asset kind, build path, bunch capacity gate, persisted setpoints, nightly temperature/RH decay, grade-to-price settlement, operating-cost posting, condition/repair/weather and NAV/resale paths are present in current source and have live callers. However the two cooler-specific rejection codes are not registered with the tool-code authority (so the dispatcher converts them into `HARNESS_ERROR`), a failed cooler does not accelerate decay of already-held bunches, the cold-store flood factors never reach the cooler, the advertised `hold_flowers` hint resolves to the wrong tool, and both florist sale paths can settle unstored bunches. |
| Economic viability | Not verifiable from source alone. No fixed-seed 365-day run was executed, so construction/energy/repair costs were not reconciled against grade preservation and avoided spoilage (carried forward as F-C6). |

## Persona and evidence posture

- **Seed:** `fc-audit-2026-12-18` (fixed and recorded for reproducibility; **not executed** in this audit).
- **Ruleset:** `standard`; **opening:** canonical `standard` opening (empty seed, no pre-built cooler); **horizon:** one 365-day crop year / 1,460 ticks, four active phases plus reflection.
- **Runtime:** **not re-probed.** No fixed-seed dispatcher probe was authorized, no `bun test`/test harness was run, and no live model provider was invoked. Every claim is **source-verified**, **committed-artifact**, or **historical**; none is `runtime-probed`.
- Scope: one asset only — `flower_cooler`. Grain bins, silos, root cellars, greenhouses, livestock, bees and processing are out of scope except where cold storage depends on them.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Construction: cash, lead and placement](02-construction.md) | Partially functional |
| 3 | [Capacity in bunches and the entry gate](03-capacity-entry-gate.md) | Partially functional |
| 4 | [Holding temperature and relative humidity](04-holding-setpoints.md) | Partially functional |
| 5 | [Nightly decay and grade/spoilage](05-nightly-decay.md) | Partially functional |
| 6 | [Decay-to-price](06-decay-to-price.md) | Fully functional |
| 7 | [Inspection, failure, repair and weather](07-inspection-failure-repair.md) | Partially functional |
| 8 | [The cooler as an enabling tool](08-enabling-tool.md) | Not functional |
| 9 | [Operating cost and labour](09-operating-cost-labour.md) | Partially functional |
| 10 | [Observation and recovery](10-observation-recovery.md) | Partially functional |
| 11 | [Resale and NAV](11-resale-nav.md) | Partially functional |
| 12 | [Failure modes and recovery](12-failure-modes.md) | Partially functional |
| 13 | [Profit, invariants and repeatability](13-profit-repeatability.md) | Not verifiable |

## Finding counts (current audit)

Critical 1 · High 6 · Medium 5 · Low 3 (15 total). See [findings-and-fixes.md](findings-and-fixes.md).

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired positive and negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.
