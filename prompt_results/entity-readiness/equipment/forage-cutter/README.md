# Forage cutter/mower (`forage_cutter`) — standalone FarmBench audit

One overall verdict: **Partially functional**. Technical support and economic viability are reported separately below; no dispatcher probe was run, so no runtime success is claimed.

- **Technical support:** partially supported. Catalog identity, purchase/lease ledger paths, mow/rake/bale work orders, wear/breakdown/service/repair, lay-up and auction/NAV settlement are wired. Several advertised capabilities are dead or soft-gated: the cutter's `harvest` operation cannot bind on its own alfalfa/cover_mix scope, cover-mix mow silently no-ops, a laid-up cutter can still be hitched and cannot be un-laid, the early-cut premium has no live caller, and storage capacity does not gate baling.
- **Economic viability:** **not verifiable** from a source-only audit. The 1.08 early-cut premium is unwired, so the cutter's primary revenue lever cannot be shown to reach cash or NAV; fixed-seed reference profitability is not entity-specific and is not evidence for this machine.

## Persona / evidence frame

Adopted persona: an agent playing one 365-day `standard`-ruleset season through public tools with the goal of owning or hiring the cutter profitably. Fixed seed **3**, ruleset **standard**, opening scenario the shipped default `createRun` farm (opening fleet has a 75 hp utility tractor at condition 65 / 3200 h; no `forage_cutter` in `starting_fleet`), horizon **365 days = 1460 ticks** (4 phases/day). Seed 3 is chosen because the committed reference labels it profitable; that label is not treated as proof of cutter profitability.

Evidence labels used throughout: **source-verified** (direct read of current `src/...`), **committed-artifact** (README.md / CHANGELOG.md / lat.md snapshot), **runtime-probed** (none in this audit), **historical** (prior audit families, not used for status). Dispatcher probes were not authorized; runtime behavior is **not re-probed**. `bun test`, the full `check` chain and live providers were not run.

## Stages (§3 of the prompt)

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity, catalog, discovery | [stage-1-identity-catalog.md](stage-1-identity-catalog.md) | Fully functional |
| 2 Acquisition: cash, lease, lead, used | [stage-2-acquisition.md](stage-2-acquisition.md) | Partially functional |
| 3 Work enabled, crop scope, compatibility | [stage-3-work-compatibility.md](stage-3-work-compatibility.md) | Partially functional |
| 4 Best/worst field conditions | [stage-4-field-conditions.md](stage-4-field-conditions.md) | Fully functional |
| 5 Settings and calibration | [stage-5-settings-calibration.md](stage-5-settings-calibration.md) | Partially functional |
| 6 Operation, capacity, buffers, refuel | [stage-6-operation-capacity-refuel.md](stage-6-operation-capacity-refuel.md) | Partially functional |
| 7 Wear, service, breakdown | [stage-7-wear-service-breakdown.md](stage-7-wear-service-breakdown.md) | Fully functional |
| 8 Repair and parts | [stage-8-repair-parts.md](stage-8-repair-parts.md) | Fully functional |
| 9 Winter lay-up and cold start | [stage-9-layup-cold-start.md](stage-9-layup-cold-start.md) | Partially functional |
| 10 Crop/enterprise interaction | [stage-10-crop-interaction.md](stage-10-crop-interaction.md) | Partially functional |
| 11 Resale, auction, NAV | [stage-11-resale-auction-nav.md](stage-11-resale-auction-nav.md) | Fully functional |
| 12 Failure modes and recovery | [stage-12-failure-recovery.md](stage-12-failure-recovery.md) | Partially functional |
| 13 Profit, invariants, repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable |

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — 15 ranked findings (Critical 1, High 5, Medium 6, Low 3), each with an exact file/symbol fix and positive/negative regression scenarios.
- [verification.md](verification.md) — method, trace boundary, labels, what was and was not re-probed, and gap list.

Top findings: **FC-01** free condition/NAV mint via no-kind `calibrate_equipment`; **FC-02** cutter `harvest` unreachable on alfalfa/cover_mix; **FC-03** 1.08 early-cut premium unwired; **FC-04** laid-up cutter still hitchable and no un-lay path; **FC-05** cover-mix mow silently no-ops.
