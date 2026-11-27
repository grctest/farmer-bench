# Milking parlor (`milking_parlor`) — FarmBench individual-entity audit

Standalone audit prompt: `plan-prompt/equipment-12-milking-parlor.md`.
Scope: the single specialist asset `milking_parlor` ("Milking parlor (6-stall)") and only the systems a milking action directly depends on (a dairy herd, a bulk tank, an operator, a buyer). No whole-dairy, feed-formulation, calf-raising, milk-marketing or whole-season conclusions are made.

## Bottom line

| Result | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the catalog, purchase/lease, delivery gate, collect→milk-lot→sale chain, mastitis/SCC/withdrawal/tank rules, repair, lay-up and auction settle real state, but the parlor is only a boolean prerequisite for an instant, machine-free `collect` action. No work order, stall cap, operator-hour cost, condition→throughput link, wear accrual, grounding/downtime gate, cold exposure or calibration seam reaches milking. |
| Economic result | **Not verifiable** (source-only) — no fixed-seed dispatcher probe was run. Source shows the 9,000,000¢/4,500,000¢/200,000¢ price basis and a real milk sale path, but also that parlor condition does not change milk output and a lease becomes a permanent free asset. Neither generic reference profitability nor one seed establishes this entity's profitability. |

Findings: **Critical 2 / High 4 / Medium 5 / Low 1** (12 total). See `findings-and-fixes.md`.

## Evidence contract

- Seed framed for the persona: `1` (**declared, not probed**); ruleset: `standard`; opening: `standard` (`src/farmbench/engine/state/opening-scenarios.ts:23`); horizon: 365 days / 1460 ticks (`src/farmbench/core/calendar.ts:12,30`; `src/farmbench/season/manager.ts:8`). No runtime claim follows from this framing.
- Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. This audit contains **source-verified** claims plus cited committed artifacts. **No dispatcher probe, no `bun test`, no full check chain, no live provider** was run; runtime is **not re-probed**.
- Source-first ordering was followed: all non-test `lat.md/*.md` (excluding `tests/**`, `.cache/**`) plus root `README.md` and `CHANGELOG.md` were read, then current `src/` was traced. `plans/` and `deferred/` were not used for status; prior audits only preserve IDs/probes.
- An unwired helper, constant, state field or notice is reported as such and is not counted as a working loop. `lat search` returned no results (no semantic index); direct reads were used.

## Stage documents

Each stage carries an evidence matrix and the full trace (public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact `file:line` symbols, evidence class).

1. `stage-1-identity-catalog-acquisition.md` — catalog ID, price/lead, used condition, purchase/lease activation, duplication.
2. `stage-2-work-enabled-compatibility.md` — `construct` reachability, schema, `checkMachineConfigure`, stall cap and capacity.
3. `stage-3-best-worst-conditions.md` — mud/frozen/forced multipliers, weather/health/parlor observability.
4. `stage-4-settings-hygiene-calibration.md` — 2×/3× cadence, mastitis risk, withdrawal, calibration seam.
5. `stage-5-operation-capacity-buffers-scheduling.md` — operator-hours, cow-time, tank buffer, `dailyMilkKg`/tank writes.
6. `stage-6-wear-service-breakdown.md` — wear, 100 h/500 km service, hazard, work-rate, grounding.
7. `stage-7-repair-parts.md` — quotes, downtime, parts delay, express/yard, once-only payment and downtime enforcement.
8. `stage-8-winter-layup-cold-start.md` — 8,500¢ lay-up, freeze risk, 8%/6-night exposure cap, recovery.
9. `stage-9-dairy-enterprise-interaction.md` — milking→milk→tank→saleable milk, SCC/components, condition sensitivity.
10. `stage-10-resale-auction-nav.md` — resale, auction commission/transport/noise/relist, scoring, lease removal.
11. `stage-11-failure-modes-recovery.md` — rejection codes, non-destructive retries, enabling tools.
12. `stage-12-profit-invariants-repeatability.md` — reconciliation, second year, invariant/ledger/tick hold.

## Supporting documents

- `findings-and-fixes.md` — ranked findings with exact fix symbols and positive/negative regressions.
- `verification.md` — what was verified, by what symbols, and what was explicitly not probed.
