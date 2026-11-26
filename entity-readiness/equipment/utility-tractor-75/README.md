# Utility tractor (75 hp) — `utility_tractor_75` — FarmBench individual-entity audit

Standalone audit of `plan-prompt/equipment-01-utility-tractor-75.md`. This folder is the only output target; no source, test, catalog, config, or `lat.md/` file was modified. Sibling entity folders were not touched.

## Persona / framing used for evidence

- **Fixed seed:** `7` (illustrative fixed seed for any source-derived arithmetic; not a runtime result).
- **Ruleset:** `standard` (the shipped default; `realism_v1`-only seams are called out explicitly).
- **Opening scenario:** canonical standard opening (`CANONICAL_OPENING_ID`), which already carries a `utility_tractor_75` at condition 65 / 3200 engine hours / 1,800,000¢ resale in `catalog/data/equipment.json#starting_fleet`.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered for the repeatability stage.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. Every claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. No runtime success is asserted from source-only inspection. Prior audits (`agent-readiness*/`, `code-quality*/`, sales/environmental) were not consulted for status; `lat.md/*.md` was used only for design intent.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the acquisition → work/wear → refuel → repair → sale/auction loop is source-wired and settles, but power/capability binding, cold-start disclosure and travel-speed physics have live gaps. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher run was executed; generic reference profitability (seed 3) does not establish profitability of this entity. A tractor-only season P&L cannot be claimed. |

No `Critical` finding was found (no core-loop blocker, state corruption, harness crash, or money mint source-verified). Ranked: **3 High, 7 Medium, 3 Low**.

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Functional (with NAV-basis caveat) |
| 2 Work enabled / compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional |
| 3 Best/worst field conditions | `stage-3-field-conditions.md` | Functional |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partially functional |
| 5 Operation, buffers, refuelling | `stage-5-operation-capacity-refuelling.md` | Functional |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Partially functional |
| 7 Repair and parts | `stage-7-repair-parts.md` | Functional |
| 8 Winter lay-up and cold start | `stage-8-winter-layup-cold-start.md` | Partially functional |
| 9 Enterprise interaction | `stage-9-enterprise-interaction.md` | Partially functional |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Cross-cutting

- `findings-and-fixes.md` — 13 ranked findings (IDs `UT75-001`..`UT75-013`), each with exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, gate-by-gate summary, and what was explicitly not run.
