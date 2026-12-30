# Prompt: The self-propelled sprayer (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`. Re-derived source-first from the current tree on 2026-12-29.

## Overall verdict

**Not verifiable** — source-only audit. Every applicable loop anchor resolves to a live caller and the documented mechanics are present, but no fixed-seed public-dispatcher probe was executed, so runtime success is not claimed.

- Technical support: **Partially functional (static, source-verified)** — the end-to-end loop is wired across catalog, tool registry, scheduler, Night machinery system, ledger, observation and scoring. A medium-severity used-equipment NAV gap and three low-severity drift items remain open.
- Economic viability: **not re-probed** — no fixed-seed 365-day run was executed; no profit conclusion is drawn.

Seed / ruleset / opening / horizon: not fixed for a probe (no probe run). Horizon semantics used throughout are the frozen 365-day / 1,460-tick crop year.

## Evidence classes used

- `source-verified` — read directly from `src/` on 2026-12-29.
- `committed-artifact` — not used as current proof.
- `runtime-probed` — none. No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live provider.
- `historical` — prior report IDs referenced only as context.

## Stage verdicts

| # | Stage | Static verdict |
|---|---|---|
| 01 | Identity, catalog, acquisition | Fully functional (static) |
| 02 | Work enabled and compatibility | Functional (static); `transport_machine` has no public create tool |
| 03 | Best/worst field conditions | Fully functional (static) |
| 04 | Settings and calibration | Fully functional (static) |
| 05 | Operation, capacity, refuel | Fully functional (static) |
| 06 | Wear, service, breakdown | Fully functional (static) |
| 07 | Repair and parts | Fully functional (static) |
| 08 | Winter lay-up and cold start | Fully functional (static) |
| 09 | Enterprise interaction | Fully functional (static) |
| 10 | Resale, auction, NAV | Partially functional (static): used NAV basis; legacy auction constants |
| 11 | Failure modes and recovery | Fully functional (static) |
| 12 | Profit, invariants, repeatability | Not verifiable (no runtime probe) |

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

