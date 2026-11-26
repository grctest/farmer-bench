# Skid loader (`skid_loader`) — FarmBench individual-entity audit

Standalone execution of `plan-prompt/equipment-09-skid-loader.md`. This folder is the only output target. No source, test, catalog, config, or `lat.md/` file was modified; sibling entity folders were not touched.

## Persona / evidence framing

- **Fixed seed:** `7` (source-derived arithmetic anchor only; not a runtime result).
- **Ruleset:** `standard` (default); `realism_v1`-only seams are called out explicitly.
- **Opening scenario:** canonical standard opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); the skid loader is **not** in `starting_fleet`, so it must be bought or leased.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered for repeatability.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized; no `bun test`, full `check` chain, or live provider was run. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; no runtime success is asserted from source-only inspection. Prior audits were consulted for neither status nor findings (none mention `skid_loader`); `lat.md/*.md` was read for design intent only.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — acquisition, fuel, wear, service, breakdown, lay-up, repair, resale and auction are source-wired and settle once, but the loader's advertised construction output is inert: `construct` work orders never change structure condition/resale, and `repair_structure` is not a consumer of loader work. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher season was executed; generic reference profitability (seed 3) does not establish this entity's profitability. Source-derived cost/price arithmetic is presented in stage 12 but is not a P&L result. |

Ranked findings: **1 Critical, 4 High, 5 Medium, 2 Low** (12 total; IDs `SL-001`–`SL-012`). No source-verified harness crash or money-mint was found; the Critical is a core-loop blocker (construction produces no fixed-asset effect).

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Functional (used-unit NAV-basis caveat `SL-007`) |
| 2 Work enabled / compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional (`SL-001`, `SL-003`, `SL-004`) |
| 3 Best/worst field conditions | `stage-3-field-conditions.md` | Functional (source-verified mechanics) |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partially functional (`SL-004`, `SL-008`) |
| 5 Operation, capacity, refuelling | `stage-5-operation-capacity-refuelling.md` | Functional (post-progress fuel gate caveat `SL-010`) |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Functional (500 km seam caveat `SL-011`) |
| 7 Repair and parts | `stage-7-repair-parts.md` | Partially functional (`SL-006`) |
| 8 Winter lay-up and cold start | `stage-8-winter-layup-cold-start.md` | Functional |
| 9 Interaction with storage/enterprise | `stage-9-enterprise-interaction.md` | **Not functional** (`SL-001`, `SL-002`) |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Partially functional (`SL-005`, `SL-007`) |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional (`SL-009`, `SL-010`) |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional / economic not verifiable |

## Cross-cutting

- `findings-and-fixes.md` — 12 ranked findings, each with exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, gate-by-gate summary, callers/rollback/duplicate/schema/units checks, and what was explicitly not run.
