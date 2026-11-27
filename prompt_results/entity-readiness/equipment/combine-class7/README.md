# Combine (used class 7) — `combine_class7` — FarmBench individual-entity audit

Standalone audit of `plan-prompt/equipment-05-combine-class7.md`. This folder is the only output target; no source, test, catalog, config, or `lat.md/` file was modified. Sibling entity folders were not touched. No web/network was used.

## Persona / framing used for evidence

- **Fixed seed:** `7` (illustrative fixed seed for any source-derived arithmetic; not a runtime result).
- **Ruleset:** `standard` (shipped default; `realism_v1`-only seams such as the odometer are called out explicitly).
- **Opening scenario:** canonical standard opening (`CANONICAL_OPENING_ID = 'standard'`, `engine/state/opening-scenarios.ts:23`), which carries `combine_class7` at condition 60 / 4100 engine hours / 5,500,000¢ catalog resale basis (`catalog/data/equipment.json#starting_fleet`; minted basis in `engine/scenario.ts:346-372`).
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered for the repeatability stage.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; there are no `runtime-probed` claims. Source-derived arithmetic can prove a dead branch or an impossibility, but cannot prove a dispatcher path succeeds. Prior audits were not consulted for status.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — acquisition → harvest/wear → refuel → repair/lay-up → sale/auction is source-wired and settles, but the 350 bu grain tank / `unload_grain` outlet, the advertised settings/calibration settlement branch, and the cold-start status readout have live gaps. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher run was executed; the published whole-farm scripted result (seed 3 profitable, seeds 1–2 not) is not a combine-only P&L. Source-verified `CC7-001` and `CC7-004` also distort any hand-derived P&L. |

No `Critical` finding was found (no core-loop blocker, state corruption, harness crash, or money mint source-verified). Ranked: **3 High, 4 Medium, 4 Low**.

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Functional (used-unit NAV-basis caveat) |
| 2 Work enabled / compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional |
| 3 Best/worst field conditions | `stage-3-field-conditions.md` | Functional |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partially functional |
| 5 Operation, capacity, refuelling | `stage-5-operation-capacity-refuelling.md` | Partially functional |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Functional |
| 7 Repair and parts | `stage-7-repair-parts.md` | Functional |
| 8 Winter lay-up and cold start | `stage-8-winter-layup-cold-start.md` | Partially functional |
| 9 Enterprise interaction | `stage-9-enterprise-interaction.md` | Partially functional |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional (economic Not verifiable) |

Each stage doc contains an evidence matrix and the full trace: public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with `file:line`, and evidence class.

## Cross-cutting

- `findings-and-fixes.md` — 11 ranked findings (`CC7-001`..`CC7-011`), each with exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, seven-gate summary, trace spine, and what was explicitly not run.
