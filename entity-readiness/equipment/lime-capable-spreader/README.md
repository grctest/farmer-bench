# Lime-capable spreader — `lime_capable_spreader` — FarmBench individual-entity audit

Standalone audit of `plan-prompt/equipment-24-lime-capable-spreader.md`. This folder is the only output target. No source, test, catalog, config, or `lat.md/` file was modified; sibling entity folders were not touched.

## Persona / framing used for evidence

- **Fixed seed:** `1` (illustrative fixed seed for any source-derived arithmetic, such as the seven-day lead pushing delivery past the final liming window; **not** a runtime result). The reference is profitable on seed 3 and unprofitable on seeds 1–2, so seed 1 does not establish entity profitability.
- **Ruleset:** `standard` (shipped default). `realism_v1`-only seams (odometer, automatic lay-up, zone coverage) are called out explicitly where they matter.
- **Opening scenario:** canonical standard opening (`CANONICAL_OPENING_ID`). `catalog/data/equipment.json#starting_fleet` does **not** include `lime_capable_spreader`, so the persona must buy or lease it; the opening fleet does carry `utility_tractor_75` at 75 hp (condition 65, 3200 h), the compatible power unit.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered only for the repeatability stage.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; no `runtime-probed` claim is made. Prior audits (`agent-readiness*/`, `code-quality*/`, sales/environmental) were consulted only *after* source analysis, and only to preserve IDs/probes; they cannot establish current status.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, price triplet, seven-day lead, buy/lease, work-order booking, wear/service/repair, lay-up, lime soil settlement, resale/auction and scoring are source-wired, but the lime-capability gate is caller-optional, the activation gate does not bind `fertilize` capability, the factory-option compatibility check is absent on the acquisition path, and several cold/NAV seams drift from their canonical authorities. |
| Economic viability | **Not verifiable** from this source-only audit. No 365-day dispatcher run was executed; the scripted reference or seed 3 profitability does not establish profitability of this one implement. A purchase + kit + lime + diesel + service + repair + lay-up + resale P&L cannot be claimed. |

No `Critical` finding was source-verified (no core-loop blocker, state corruption, harness crash or money mint in the standard path). Ranked: **3 High, 10 Medium, 2 Low**.

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Functional |
| 2 Acquisition: cash, lease, lead, used | `stage-2-acquisition.md` | Partially functional |
| 3 Factory option and compatibility | `stage-3-factory-option-compatibility.md` | Partially functional |
| 4 Best and worst field conditions | `stage-4-field-conditions.md` | Functional |
| 5 Settings and calibration | `stage-5-settings-calibration.md` | Partially functional |
| 6 Operation, capacity, buffers, refuel | `stage-6-operation-capacity-refuel.md` | Partially functional |
| 7 Wear, service and breakdown | `stage-7-wear-service-breakdown.md` | Partially functional |
| 8 Repair and parts | `stage-8-repair-parts.md` | Functional |
| 9 Winter lay-up and cold start | `stage-9-winter-layup-cold-start.md` | Partially functional |
| 10 Crop / enterprise interaction | `stage-10-crop-interaction.md` | Partially functional |
| 11 Resale, auction and NAV | `stage-11-resale-auction-nav.md` | Partially functional |
| 12 Failure modes and recovery | `stage-12-failure-recovery.md` | Partially functional |
| 13 Profit, invariants, repeatability | `stage-13-profit-invariants-repeatability.md` | Not verifiable |

## Cross-cutting

- `findings-and-fixes.md` — 15 ranked findings (`LCS-001`..`LCS-015`), each with an exact file/symbol fix plus positive and negative regression scenarios. Historical IDs preserved where applicable: `M-58-2` → `LCS-001`, `H-58-1` → `LCS-012` (historical only, not current-status evidence).
- `verification.md` — read list, evidence-label ledger, seven-gate summary, explicit list of what was not run.

## Source-first method

Registry assembly (`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore`) was traced before engine handlers; callers of every named helper were searched. A helper, constant, state field or notice with no live caller is not counted as a loop. Link targets use `file:line` against the current tree.
