# FarmBench individual-entity audit — `biochar` (Biochar)

**Target.** One **engine-only profile**: `AMENDMENT_PROFILES#biochar` (9,800¢/acre, uptake 1.07, water +0.12, N 0, 730-day duration). It is **not** a catalog product. Scope excludes crops/weather/labour except where a biochar application depends on them.

**Bottom line.** Biochar is source-wired through the engine amendment seam with live uptake/water effects and a persisted multi-year record. Its advertised 730-day duration is silently truncated by the 730-day absolute-expiry cap when applied after day 1, and a long-duration amendment cannot fully mature within a 365-day scored horizon. No runtime probe; economics unverified.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Engine loop live and effective, but engine-only with a truncated duration and no catalog/inventory authority.
- **Technical support: source-supported through the amendment seam.** Uptake 1.07 and water +0.12 reach crop quality/water; record persists across years.
- **Economic results: not verifiable (source-only).** No biochar counterfactual; 730-day benefit exceeds the 365-day scored horizon.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | engine profile, not catalog product |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct charge, no inventory/lead time |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | 1.07 uptake, +0.12 water, 730 d truncated |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | no misuse penalty; stacking capped 1.2 |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live agronomy quality/water paths |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tool only; no dedicated alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
