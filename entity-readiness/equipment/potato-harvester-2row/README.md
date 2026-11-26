# Potato harvester (2-row trailed) — `potato_harvester_2row` — FarmBench individual-entity audit

Standalone audit of `plan-prompt/equipment-29-potato-harvester-2row.md`. This folder is the only output target. No source, test, catalog, config, or `lat.md/` file was modified; sibling entity folders were not touched; no web/network was used.

## Persona / framing used for evidence

- **Fixed seed:** `17` (fixed seed recorded for any source-derived arithmetic only; **no runtime result is claimed**).
- **Ruleset:** `standard` (default). `realism_v1`-only seams (odometer, automatic lay-up) are called out explicitly.
- **Opening scenario:** canonical standard opening, year 0 / day 1 / morning (`engine/clock.ts#createInitialClock:77`), cash and fleet from `catalog/data/equipment.json#starting_fleet`. The harvester is **not** in the opening fleet; it must be bought or leased (`buy_machine` / `lease_machine`). Potato lift window is Aug 15–Oct 15 (`catalog/data/crops/potato.json#harvest.window`), so a day-1 order with the catalog 35-day lead delivers day 36, before the window.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered for stage 13.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; there are **no `runtime-probed` claims**. Source-derived arithmetic can prove a dead branch, a unit mismatch, or an impossibility, but cannot prove a dispatcher path succeeds. Prior audits were read only for context and finding-ID preservation; current status was re-derived from `src/` first.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, acquisition/lease, wear/service/repair economics, cure grading at settlement, auction/NAV and the guard rejections are source-wired; the crop-scope gate, the advertised 2 ac/h rate, lay-up blocking, cold-start risk reporting, stone downtime and storage/cure observability have material live gaps. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher run was executed. Source-verified defects (dead catalog rate, invented combine settings, detached custom-work income, bypassable yard-skill gate) distort any hand-derived harvester P&L, and the published whole-farm reference is not a harvester-only margin. |

No `Critical` finding was source-verified (no core-loop blocker, state corruption, harness crash, or money mint). Ranked: **5 High, 6 Medium, 3 Low**.

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Functional |
| 2 Acquisition (cash/lease/lead/custom hire/used) | `stage-2-acquisition.md` | Partially functional |
| 3 Work enabled, crop scope, compatibility | `stage-3-work-enabled-crop-scope.md` | Partially functional |
| 4 Best and worst field conditions | `stage-4-field-conditions.md` | Functional (observability caveat) |
| 5 Settings and calibration | `stage-5-settings-calibration.md` | Partially functional |
| 6 Operation, capacity, buffers, refuel | `stage-6-operation-capacity-refuel.md` | Partially functional |
| 7 Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Functional |
| 8 Repair and parts | `stage-8-repair-parts.md` | Partially functional |
| 9 Winter lay-up and cold start | `stage-9-winter-layup-cold-start.md` | Partially functional |
| 10 Crop/enterprise interaction | `stage-10-crop-enterprise-interaction.md` | Partially functional |
| 11 Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Functional |
| 12 Failure modes and recovery | `stage-12-failure-modes-recovery.md` | Partially functional |
| 13 Profit, invariants, repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional (economic Not verifiable) |

Each stage doc contains an evidence matrix and the full trace: public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with `file:line`, and evidence class.

## Cross-cutting

- `findings-and-fixes.md` — 14 ranked findings (`PH2-001`..`PH2-014`), each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, seven-gate summary, trace spine, and what was explicitly not run.
