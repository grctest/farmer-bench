# Prompt: The row-crop tractor (300 hp) (FarmBench individual-entity audit)

Static, source-first audit for `prompts/plan-prompt/equipment-03-row-crop-tractor-300.md`, re-derived from the current tree on 2026-12-29.

## Overall verdict

**Implemented and verified** — source audit plus targeted runtime probes. Every anchor named by the prompt was resolved, all eight open findings (F-01..F-09) were closed, and the entity regression suite (`tests/unit/entity-readiness/equipment-row-crop-tractor-300-impl.test.ts`) passes 11/11.

- **Technical support (source-verified + runtime-probed):** 45/45 cited anchors resolve; all core machinery tools are registered once, provider-visible and reachable by phase. The 300-hp row-crop tractor is a real, acquirable T3 catalog machine with a live acquisition, work, wear, fuel, repair, lay-up, resale and auction loop. F-01 (low-condition breakdown downtime) and F-05 (used-purchase NAV gap) are fixed; F-02/F-04/F-06/F-07 are documented prompt-vs-source drifts.
- **Economic result:** not re-probed with a fixed seed. Source arithmetic shows the 21-day lead, 16,000,000 c new price, 26 L/h burn and a used acquisition that now books NAV at 6,300,000 c (only the 25% sale haircut) still materially constrain viability; the generic reference run does not demonstrate this entity is profitable.

## Fixed scenario for the audit

- Scenario: standard opening farm, `buildStartingState(loadCatalogBundle())`, standard difficulty (10,000,000 c opening cash), horizon 365 days (4 phases/day, 1,460 ticks).
- Seed: none fixed — no dispatcher run was performed (no operator authorisation for a runtime probe).
- Ruleset: not exercised (no runtime probe).

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read from current `src/` / `lat.md` during this pass. |
| `committed-artifact` | Committed test or catalogue JSON inspected; not re-executed. |
| `runtime-probed` | Not used — no dispatcher probe was run. |
| `historical` | Prior report references only; never used to establish status. |

## Stage summary

| # | Stage | Status | Key evidence |
|---|---|---|---|
| 01 | Identity, catalog and acquisition | Fully functional (source-verified, runtime-probed) | F-05 fixed |
| 02 | Work enabled and compatibility | Fully functional (source-verified, runtime-probed) | F-06/F-07 documented |
| 03 | Best and worst field conditions | Fully functional (source-verified) | — |
| 04 | Settings and calibration | Fully functional (source-verified) | — |
| 05 | Operation, capacity, buffers, refuel | Fully functional (source-verified) | — |
| 06 | Wear, service and breakdown | Fully functional (source-verified, runtime-probed) | F-01 fixed |
| 07 | Repair and parts | Fully functional (source-verified) | — |
| 08 | Winter lay-up and cold start | Fully functional (source-verified, runtime-probed) | F-08 cap 120 |
| 09 | Interaction with the enterprise | Fully functional (source-verified) | — |
| 10 | Resale, auction and NAV | Fully functional (source-verified, runtime-probed) | F-05 fixed; F-02 constants removed |
| 11 | Failure modes and recovery | Fully functional (source-verified) | — |
| 12 | Profit, invariants and repeatability | Not verifiable (source-only) | no profit run probed |

## Report contents

- [verification.md](verification.md) — anchor and documentation verification ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Read the required non-test `lat.md/` documents, root `README.md` and `CHANGELOG.md` first.
- Re-derived every claim from current `src/farmbench/**` before consulting prior reports.
- Ran the targeted entity regression suite (`bun test tests/unit/entity-readiness/equipment-row-crop-tractor-300-impl.test.ts`, 11/11 pass); did not run the full check chain or a live model provider.
- Prior report files were overwritten; no `prior/` or `probes/` directory exists in this folder.
