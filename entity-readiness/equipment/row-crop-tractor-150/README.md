# Row-crop tractor (150 hp) — `row_crop_tractor_150` — FarmBench individual-entity audit

Standalone execution of `plan-prompt/equipment-02-row-crop-tractor-150.md`. This folder is the only output target; no source, test, catalog, config, or `lat.md/` file was modified, and no sibling entity folder was touched.

## Persona / framing used for evidence

- **Fixed seed:** `7` (illustrative fixed seed for any source-derived arithmetic; not a runtime result).
- **Ruleset:** `standard` (the shipped default; `realism_v1`-only seams are called out explicitly).
- **Opening scenario:** canonical standard opening (`CANONICAL_OPENING_ID = 'standard'`, `engine/state/opening-scenarios.ts:23`). The shipped `starting_fleet` already carries a `row_crop_tractor_150` at **condition 55 / 5800 engine-hours / 3,800,000¢ resale** (`catalog/data/equipment.json:889-893`). That unit is ~5,700 hours past its 100-hour service clock (`lastServiceEngineHours` defaults to `engineHours`, so `machineHoursUntilService` reads 100, not negative) and is above the 40-point grounding floor, so it can work but is a poor specimen.
- **Horizon:** one 365-day crop year / 1460 phase ticks; a second season is considered in stage 12.
- **Runtime:** **not re-probed.** Dispatcher probes were not authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. No runtime success is asserted from source-only inspection. Prior audits were not used for status; `lat.md/*.md` was used only for design intent, and prior reports only to preserve finding-ID naming conventions.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — identity/catalog, acquisition, fuel logistics, wear/breakdown, repair, lay-up, auction and NAV settlement are source-wired and settle, but power/capability binding, cold-start disclosure, calibration's persisted effect, travel-speed physics and lease-state stamping have live gaps. |
| Economic viability | **Not verifiable** from this source-only audit. No dispatcher run was executed; generic reference profitability (seed 3) does not establish profitability of this machine. No tractor-only season P&L is claimed. |

No `Critical` finding was source-verified (no core-loop blocker, state corruption, harness crash, or money mint). Ranked: **3 High, 8 Medium, 3 Low** (14 total).

## Stage documents

| Stage | File | Technical verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Functional (NAV-basis and lease-state caveats) |
| 2 Work enabled / compatibility | `stage-2-work-enabled-compatibility.md` | Partially functional |
| 3 Best/worst field conditions | `stage-3-field-conditions.md` | Functional |
| 4 Settings and calibration | `stage-4-settings-calibration.md` | Partially functional |
| 5 Operation, buffers, refuelling | `stage-5-operation-capacity-refuelling.md` | Functional |
| 6 Wear, service, breakdown | `stage-6-wear-service-breakdown.md` | Functional (500 km dead) |
| 7 Repair and parts | `stage-7-repair-parts.md` | Functional |
| 8 Winter lay-up and cold start | `stage-8-winter-layup-cold-start.md` | Partially functional |
| 9 Enterprise interaction | `stage-9-enterprise-interaction.md` | Partially functional |
| 10 Resale, auction, NAV | `stage-10-resale-auction-nav.md` | Functional |
| 11 Failure modes and recovery | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Cross-cutting

- `findings-and-fixes.md` — 14 ranked findings (IDs `RC150-001`..`RC150-014`), each with an exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, gate-by-gate summary, and what was explicitly not run.
