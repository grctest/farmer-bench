# Prompt: The self-propelled sprayer (FarmBench individual-entity audit)

Audit report for `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`. Re-derived source-first from the current tree on 2026-12-29; all findings closed and regression-tested on 2026-01-02.

## Overall verdict

**Implemented** — every finding in this report is closed in the current tree and verified by a targeted regression test (`tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts`: 26 pass; the 1 remaining failure, `FB-SP-03`, is a pre-existing `glyphosate` catalog-data gap unrelated to these findings).

- Technical support: **Functional (source-verified + unit-tested)** — the end-to-end loop is wired across catalog, tool registry, scheduler, Night machinery system, ledger, observation and scoring. The medium-severity used-equipment NAV gap (SP-01) and all three low-severity drift items (SP-04 switch speed, RTK overlap strength, legacy auction constants), the over-application double-charge (SP-10) and the `transport_machine` create path are implemented and covered by tests.
- Economic viability: **not re-probed** — no fixed-seed 365-day run was executed; no profit conclusion is drawn.

Seed / ruleset / opening / horizon: not fixed for a probe (no probe run). Horizon semantics used throughout are the frozen 365-day / 1,460-tick crop year.

## Evidence classes used

- `source-verified` — read directly from `src/` on 2026-12-29 and 2026-01-02.
- `committed-artifact` — not used as current proof.
- `runtime-probed` — targeted `bun test` runs on 2026-01-02 (`equipment-self-propelled-sprayer`, `equipment-pull-type-sprayer-60ft`, `household-upkeep-calibration`, `equipment-grain-header-20ft`, `equipment-mulcher`). No fixed-seed full-year dispatcher probe, no full check chain, no live provider.
- `historical` — prior report IDs referenced only as context.

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 01 | Identity, catalog, acquisition | Fully functional (source-verified + tested) |
| 02 | Work enabled and compatibility | Functional (source-verified + tested); `transport_machine` is publicly creatable via `start_work_order` |
| 03 | Best/worst field conditions | Fully functional (source-verified) |
| 04 | Settings and calibration | Fully functional (source-verified + tested): guidance strength drives overlap |
| 05 | Operation, capacity, refuel | Fully functional (source-verified) |
| 06 | Wear, service, breakdown | Fully functional (source-verified) |
| 07 | Repair and parts | Fully functional (source-verified) |
| 08 | Winter lay-up and cold start | Fully functional (source-verified) |
| 09 | Enterprise interaction | Fully functional (source-verified) |
| 10 | Resale, auction, NAV | Fully functional (source-verified + tested): used NAV matches the disclosed quote; legacy constants removed |
| 11 | Failure modes and recovery | Fully functional (source-verified) |
| 12 | Profit, invariants, repeatability | Not verifiable (no full-year runtime probe) |

## Report contents

- [verification.md](verification.md) — anchor/evidence inventory
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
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

- Read `lat.md/` non-test docs plus root `README.md` and `CHANGELOG.md` first.
- Re-derived every mechanic from `src/`. Named helper existence is not treated as proof: each anchor was checked for a live production caller.
- Every material claim is labelled with its evidence class. Source-derived arithmetic is used only for impossibility/consistency checks (for example the used-equipment NAV computation), never as a claim that a dispatcher path succeeds.
- No source, tests, catalogs, config or `lat.md/` files were modified.

