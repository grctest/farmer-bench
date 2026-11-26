# Beet defoliator + lifter set — `beet_defoliator_lifter` — FarmBench individual-entity audit

Standalone audit of `plan-prompt/equipment-30-beet-defoliator-lifter.md`. This folder is the only output target. No source, test, catalog, config, or `lat.md/` file was modified; sibling entity folders were not touched; no web/network was used. `bun test`, the full check chain, and live providers were not run; no dispatcher probe was authorized.

## Persona / framing used for evidence

- **Fixed seed:** `3` (recorded for source-derived arithmetic only; **no runtime result is claimed**). Seed 1/3 whole-farm reference profitability is whole-farm, not this set's margin.
- **Ruleset:** `standard` (default). `realism_v1`-only seams (odometer, automatic lay-up) are called out explicitly.
- **Opening scenario:** canonical standard opening, year 0 / day 1 / morning (`engine/clock.ts#createInitialClock`), opening cash/fleet from `catalog/data/equipment.json#starting_fleet`. The set is **not** in the opening fleet; it must be bought or leased. Sugar-beet lifting window is taken from the crop catalog; a day-1 new order carries the 42-day catalog lead.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered for stage 13.
- **Runtime:** **not re-probed.** Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; there are **no `runtime-probed` claims**. Source-derived arithmetic can prove a dead branch, unit drift, or an unreachable seam, but cannot prove a dispatcher path succeeds. Prior audits were not consulted for current status; findings were derived from `src/` first.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, acquisition/lease/lead, weather/wear/hazard/repair/auction formulas and guard rejections are source-wired; the bound-machine crop-scope gate, the 2.5 ac/h catalog rate, the co-op-only gate, the clamp/frost seam, wear attribution to the set, and lay-up blocking have material live gaps. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher run was executed. Source-verified defects (dead rate, absent clamp/frost physics, contract fallback, lease repair floor) distort any hand-derived set P&L, and the published whole-farm reference is not a set-only margin. |

No `Critical` finding was source-verified (no core-loop blocker, state corruption, harness crash, or money mint). Ranked: **6 High, 4 Medium, 3 Low** (13 total).

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Functional |
| 2 Acquisition (cash/lease/42-day lead/used) | `stage-2-acquisition.md` | Partially functional |
| 3 Work enabled, crop scope, compatibility | `stage-3-work-enabled-crop-scope.md` | Partially functional |
| 4 Best and worst field conditions | `stage-4-field-conditions.md` | Partially functional |
| 5 Settings and calibration | `stage-5-settings-calibration.md` | Partially functional |
| 6 Operation, capacity, buffers, refuel | `stage-6-operation-capacity-refuel.md` | Partially functional |
| 7 Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Partially functional |
| 8 Repair and parts | `stage-8-repair-parts.md` | Partially functional |
| 9 Winter lay-up and cold start | `stage-9-winter-layup-cold-start.md` | Partially functional |
| 10 Crop/enterprise interaction | `stage-10-crop-enterprise-interaction.md` | Partially functional |
| 11 Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Functional |
| 12 Failure modes and recovery | `stage-12-failure-modes-recovery.md` | Partially functional |
| 13 Profit, invariants, repeatability | `stage-13-profit-invariants-repeatability.md` | Not verifiable (economic) |

Each stage doc contains an evidence matrix and the full trace: public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with `file:line`, and evidence class.

## Cross-cutting

- `findings-and-fixes.md` — 13 ranked findings (`BDL-001`..`BDL-013`), each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, seven-gate summary, trace spine, and what was explicitly not run.
