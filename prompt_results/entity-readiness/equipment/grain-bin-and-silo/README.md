# Grain bin (hopper) / silo — individual-entity audit

## Verdicts

- **Overall: Partially functional.** The hopper-bin storage complex is real, persisted state with live Night mechanics and specific rejection codes, but several advertised loops are broken or advisory: failed-asset spoilage is global rather than bin-scoped, drying/aeration leave wet-holding clocks running, silo heating never changes bushels, and the mycotoxin sample-grade gate is not applied at every outlet.
- **Technical support: Partial.** Exposed/reachable/executed/effective/settled largely hold for prep, aeration, capacity, Night shrink and structure sale; observable/recoverable and repeatability have material gaps (GB-03, GB-04, GB-09, GB-11).
- **Economic result: Not verifiable.** No dispatcher probe or season run was executed (not authorized). Committed artifacts publish a reference year that is unprofitable on seed 1 and contain no storage-specific profit band (BS-08). Source-only arithmetic cannot establish storage profitability.

## Persona, scope and evidence posture

- Entity: `grain_bin_hopper` ("Grain bin (hopper)", 1000 bu, condition 70, 800000¢ basis) plus infrastructure kinds `grain_bin` (due day 160) and `silo` (due day 210).
- Recorded parameters (not played): seed `farmbench` (source default in `src/farmbench/engine/system-seed.ts#systemSeed`); ruleset `standard`; opening `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); horizon 365 days / 1460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`).
- Evidence labels used: **source-verified** (current `src/` symbols and callers), **committed-artifact** (dated published baseline/README/CHANGELOG), **historical** (prior audit folders used only for IDs/probes), **runtime-probed** (none — dispatcher probes were not authorized).
- No `bun test`, full check chain, live provider, CLI command or dispatcher probe was run. No source, test, catalog, config, `lat.md/` or sibling audit folder was modified.
- Prompt-named design docs `lat.md/storage-logistics.md`, `lat.md/crop-quality.md`, `lat.md/drying.md`, `lat.md/infrastructure.md`, `lat.md/scenario.md` do not exist as files; the corresponding content is consolidated in `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/machinery-labor.md` and other existing docs. The prompt-named `repairStructureToolEntries` is exported as `repairToolEntries` in `src/farmbench/tools/registry/machinery-repair.ts:29`. These are documentation-index discrepancies, not engine findings.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 6 | 5 | 2 |

## Stage verdicts

| §3 stage | Document | Verdict |
|---|---|---|
| 1 Identity, catalog and acquisition | [stage-1-identity-catalog-and-acquisition.md](stage-1-identity-catalog-and-acquisition.md) | Partially functional |
| 2 Capability and compatibility | [stage-2-capability-and-compatibility.md](stage-2-capability-and-compatibility.md) | Partially functional |
| 3 Best and worst conditions | [stage-3-best-and-worst-conditions.md](stage-3-best-and-worst-conditions.md) | Partially functional |
| 4 Settings and calibration | [stage-4-settings-and-calibration.md](stage-4-settings-and-calibration.md) | Fully functional |
| 5 Operation and capacity | [stage-5-operation-and-capacity.md](stage-5-operation-and-capacity.md) | Partially functional |
| 6 Wear, service and breakdown | [stage-6-wear-service-and-breakdown.md](stage-6-wear-service-and-breakdown.md) | Partially functional |
| 7 Repair and parts | [stage-7-repair-and-parts.md](stage-7-repair-and-parts.md) | Partially functional |
| 8 Winter, cold and storm exposure | [stage-8-winter-cold-and-storm-exposure.md](stage-8-winter-cold-and-storm-exposure.md) | Partially functional |
| 9 Interaction with crops, livestock and storage | [stage-9-interaction-with-crops-livestock-and-storage.md](stage-9-interaction-with-crops-livestock-and-storage.md) | Partially functional |
| 10 Resale, auction and NAV | [stage-10-resale-auction-and-nav.md](stage-10-resale-auction-and-nav.md) | Partially functional |
| 11 Failure modes and recovery | [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) | Partially functional |
| 12 Profit, invariants and repeatability | [stage-12-profit-invariants-and-repeatability.md](stage-12-profit-invariants-and-repeatability.md) | Not verifiable |

## Top issues

- **GB-01 (High):** failed-bin spoilage is a global inventory multiplier, not bin-scoped.
- **GB-02 (High):** no buy/build path for the hopper bin; `grain_bin`/`silo` infrastructure assets register with no cash debit.
- **GB-03 (High):** `dry_batch`/`aerate` do not clear wet-holding clocks, so dry grain keeps paying wet spoilage and heating notices.
- **GB-04 (High):** silo heating is notice-only; `siloHeatingLossBu` and `SILO_HEATING_EVENT_PROPOSAL` have no live callers.
- **GB-05 (High):** mycotoxin sample-grade gate is absent from Night limit-order fills.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
