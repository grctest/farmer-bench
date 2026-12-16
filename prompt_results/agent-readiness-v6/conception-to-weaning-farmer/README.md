# Conception-to-weaning farmer — agent readiness audit (v6)

**Persona:** calf-crop maximiser. Edge is live births that survive: conception, gestation, dystocia, colostrum, weaning.
**Verdict: Partially functional.** Technical support: breeding, gestation, calving, dystocia, colostrum, mortality, weaning and sale gates are wired; a lost pregnancy is invisible and the legacy mortality stub remains. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted livestock-systems, livestock, nutrient-herd-detail, community-welfare, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_herd_status`/`inspect`/`growth_curve`/`reserves` → `manage_livestock breed`/`schedule_sync_protocol` → Night `advanceHerdGestation`/`advanceHerdForTick` → calving + dystocia → colostrum/neonatal mortality → wean → sale/processing gates → NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Conception | fully functional | [stage-2-conception.md](stage-2-conception.md) |
| 3 | Gestation | partially functional | [stage-3-gestation.md](stage-3-gestation.md) |
| 4 | Calving | fully functional | [stage-4-calving.md](stage-4-calving.md) |
| 5 | Neonatal | fully functional | [stage-5-neonatal.md](stage-5-neonatal.md) |
| 6 | Weaning and sale gates | fully functional | [stage-6-weaning-and-sale-gates.md](stage-6-weaning-and-sale-gates.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| CW-1 | High | `mortalityCheck` is a compatibility stub with no caller; live neonatal mortality runs through `dailyMortality`/`colostrumMortalityInputs` (prior C-01) | `src/farmbench/engine/livestock.ts#mortalityCheck` |
| CW-2 | Medium | A lost pregnancy silently reopens the herd: no notice, movement row or loss counter distinguishes it from an open herd | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` |
| CW-3 | Low | Forecast `parturition` rows are cleared by species, not herd id, so a multi-herd farm can clear the wrong row | `src/farmbench/engine/livestock.ts` (scheduled sweep at 722-736) |

C-02 is resolved (due day/year published with `forecastOnly`); C-04 is partially closed (scratch files reduced). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
