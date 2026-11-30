# Entity readiness audit — flower cooler (`flower_cooler`)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-C1 — F-C1 [Critical] cooler engine assets are unreachable — no build tool or opening instance; F-C3 — F-C3 [Medium] sale/grading tools still do not require a working cooler; F-C4 — F-C4 [Medium] no operating/energy cost posted on live ticks; F-C5 — F-C5 [Medium] nightly decay reads stamped lot values, not live cooler condition; F-C6 — F-C6 [Medium] economic viability not established

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional.** Technical support: **Partially functional (engine ready, tool-unreachable)**. Economic viability: **Not verifiable; no reachable cooler budget loop was run**.

The prompt's premise that no `flower_cooler` kind exists is now stale: the kind, build spec, bunch-capacity field, cooling/capacity gates and nightly decay are present. The remaining blocker is reachability — `buildFlowerCoolerStructure` has no tool caller and the opening template is deliberately not applied — so no agent can own a cooler through tools.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

Confirmed live: `holdFlowers` enforces `COOLING_REQUIRED`/`COOLER_FULL` and stamps cooler setpoints; `advanceFlowerQuality` has a live Night caller; `failedStorageSpoilageFactor` includes `flower_cooler` on the sale side.

## Stage index

[Stage 1 — Identity, catalog and discovery](stage-1-identity-catalog-discovery.md) · [Stage 2 — Construction: cash, lead and placement](stage-2-construction-cash-lead-placement.md) · [Stage 3 — Capacity in bunches and the entry gate](stage-3-bunch-capacity-entry-gate.md) · [Stage 4 — Holding temperature and relative humidity](stage-4-holding-temperature-humidity.md) · [Stage 5 — Nightly decay and grade/spoilage](stage-5-nightly-decay-grade-spoilage.md) · [Stage 6 — Decay-to-price](stage-6-decay-to-price.md) · [Stage 7 — Inspection, failure, repair and weather](stage-7-inspection-failure-repair-weather.md) · [Stage 8 — The cooler as an enabling tool](stage-8-enabling-tool.md) · [Stage 9 — Operating cost and labour](stage-9-operating-cost-labour.md) · [Stage 10 — Observation and recovery](stage-10-observation-recovery.md) · [Stage 11 — Resale and NAV](stage-11-resale-nav.md) · [Stage 12 — Failure modes and recovery](stage-12-failure-recovery.md) · [Stage 13 — Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Partial | engine shapes exist; no build tool |
| Reachable | Fail | no tool or opening instance creates a cooler (F-C1) |
| Executed | Partial | hold gate live; sales do not require cooler |
| Effective | Partial | nightly decay live; operating cost unwired |
| Observable/recoverable | Partial | hold rejections specific; no cooler observation |
| Settled/durable | Partial | builder posts once but is unreachable |
| Repeatable/economical | Not verifiable | no runtime season |

## Ranked findings

- **F-C1 [Critical]** cooler engine assets are unreachable — no build tool or opening instance
- **F-C3 [Medium]** sale/grading tools still do not require a working cooler
- **F-C4 [Medium]** no operating/energy cost posted on live ticks
- **F-C5 [Medium]** nightly decay reads stamped lot values, not live cooler condition
- **F-C6 [Medium]** economic viability not established

## Now-fixed items (no longer reproduce on current source)

- **F-C2 — RESOLVED:** bunch-capacity entry gate is live: `flowerCoolingGate`/`flowerCoolerCapacityGate` are called by `holdFlowers` with `COOLER_FULL`/`COOLING_REQUIRED` and only remaining capacity is accepted

**Count:** 5 active finding(s); 1 resolved since the prior pack.
