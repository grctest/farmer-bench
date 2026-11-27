# Barn / machine shed — individual-entity audit

FarmBench agentic-readiness audit for the two fixed structures `barn` (2000 sq_ft, condition 70, 2,500,000¢) and `machine_shed` (3000 sq_ft, condition 70, 2,000,000¢).

## Verdicts

- **Overall: Partially functional.** Both structures are distinct, persisted, NAV-priced assets with live storm/flood damage, observation, repair and sale paths. Their defining services are not attached to them: the barn's 20-head failure loss is wired to a different infrastructure asset, the machine shed is a dead id with no lay-up/cover/capacity linkage, and protection is free and permanent. Repair pricing mints NAV on a damaged basis.
- **Technical support: Partial.** Exposed, reachable, executed, settled/durable largely hold. Effective and repeatable fail for barn capacity, shed lay-up and flood recovery; recoverability is partial (passive damage notices).
- **Economic result: Not verifiable.** No dispatcher probe or season run was executed (not authorized); runtime is **not re-probed**. Committed artifacts publish a whole-farm reference year (seed 3 profitable, seeds 1–2 unprofitable) with no barn/shed profit band, and source arithmetic proves a repair-basis NAV mint. Neither generic profitability nor one seed establishes these structures' profitability.

## Persona, scope and evidence posture

- Entity in scope: the `barn` and `machine_shed` structures and the animal-housing / equipment-lay-up services that directly depend on them; the 20-head loss, 40% storm cap and 15% flood exposure are treated as claims to prove, not accept.
- Recorded parameters (not played): seed `farmbench` (`systemSeed` default); ruleset `standard`; canonical opening (`CANONICAL_OPENING_ID`); horizon 365 days / 1460 ticks (`TICKS_PER_CROP_YEAR`).
- Evidence labels: **source-verified** (current `src/` symbols and callers), **committed-artifact** (dated published README/CHANGELOG claims), **historical** (no prior barn/shed audit existed), **runtime-probed** (none).
- Not run: `bun test`, full check chain, CLI commands, live providers, dispatcher probes. No source, test, catalog, config, `lat.md/`, `plans/`, `deferred/` or sibling audit folder was modified.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 2 | 4 | 4 | 3 |

## Stage verdicts

| §3 stage | Document | Verdict |
|---|---|---|
| 1 Identity, catalog and acquisition | [stage-1-identity-catalog-and-acquisition.md](stage-1-identity-catalog-and-acquisition.md) | Partially functional |
| 2 Capability and compatibility | [stage-2-capability-and-compatibility.md](stage-2-capability-and-compatibility.md) | Partially functional |
| 3 Best and worst conditions | [stage-3-best-and-worst-conditions.md](stage-3-best-and-worst-conditions.md) | Partially functional |
| 4 Settings and calibration | [stage-4-settings-and-calibration.md](stage-4-settings-and-calibration.md) | Partially functional |
| 5 Operation and capacity | [stage-5-operation-and-capacity.md](stage-5-operation-and-capacity.md) | Partially functional |
| 6 Wear, service and breakdown | [stage-6-wear-service-and-breakdown.md](stage-6-wear-service-and-breakdown.md) | Partially functional |
| 7 Repair and parts | [stage-7-repair-and-parts.md](stage-7-repair-and-parts.md) | Partially functional |
| 8 Winter, cold and storm exposure | [stage-8-winter-cold-and-storm-exposure.md](stage-8-winter-cold-and-storm-exposure.md) | Partially functional |
| 9 Interaction with crops, livestock and storage | [stage-9-interaction-with-crops-livestock-and-storage.md](stage-9-interaction-with-crops-livestock-and-storage.md) | Partially functional |
| 10 Resale, auction and NAV | [stage-10-resale-auction-and-nav.md](stage-10-resale-auction-and-nav.md) | Partially functional |
| 11 Failure modes and recovery | [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) | Partially functional |
| 12 Profit, invariants and repeatability | [stage-12-profit-invariants-and-repeatability.md](stage-12-profit-invariants-and-repeatability.md) | Not verifiable |

## Top issues

- **BMS-01 (Critical):** a failed opening barn never removes 20 head of housing; barn sq_ft never gates stocking — the penalty is wired to a separate, absent infrastructure asset.
- **BMS-02 (Critical):** `repair_structure` charges the damaged resale basis but restores an inflated full basis, minting NAV (~1.75M¢ on one full barn repair from source arithmetic).
- **BMS-03 (High):** `machine_shed` appears only in the opening-state file; lay-up is a bare machine flag with no shed identity, cover condition or capacity.
- **BMS-04 (High):** `protect_flood_assets` is free, permanent and unvalidated — one Day-1 call shields all future floods.
- **BMS-05 (High):** laid-up machines remain schedulable and keep wearing/breaking down; there is no draw-out tool.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
