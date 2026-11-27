# Stage 5 — Health and biosecurity

Dogs can be treated and can sicken or die through the generic herd health/disease/mortality paths, but the guardian predation reduction reads only a walk stamp and a control `conditionPct` — it never reads `healthPct` or `head`, so an injured or dead dog keeps its full published deterrence.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Treatment/health via generic `manage_livestock` health actions; no dog-specific health tool. | [S] |
| Reachable | `recordTreatment` works for any herd id; withdrawal gates apply via `checkLivestockSaleAllowed`. | [S] |
| Executed | `advanceHerdDisease` and mortality run nightly in the tick; dog health changes. | [S] |
| Effective | Health/death persist, **but do not change predation contribution** — `guardianWalkReduction` ignores both. | [S] |
| Observable + recoverable | `get_herd_status` surfaces health and treatment withdrawal; enabling tools named. | [S] |
| Settled + durable | Veterinary fees post to ledger; health persists across ticks. | [S] |
| Repeatable + economical | Repeatable; a dead dog still "works" economically — protects with zero upkeep after death. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock` treat/vaccinate actions; `schedule_health_programme`, `run_herd_diagnostic`; fallback schemas carry `herdId`, `product`, `withdrawalTicks`.
- **Registration / availability predicate.** `LIVESTOCK_ONLY_TOOLS` includes herd-health tools (`registry.ts:485`); gated on livestock domain.
- **Handler.** `recordTreatment` (`livestock-health.ts:33-70`) validates group/product/withdrawal; `checkLivestockSaleAllowed` enforces withdrawal.
- **Engine mutation.** `advanceHerdDisease` applies disease/health changes in `thermalReserveForHerd` caller (`livestock-tick.ts:751-764`); injury in `advancePredationNight` lowers `healthPct` by 5 (`predation.ts:578-583`); kills reduce `head` (`:568-577`).
- **Scheduler / Night caller.** `labor-system.ts:600` calls `advancePredationNight`; night tick advances disease and mortality.
- **Persisted state + invariants.** `healthPct`, `disease`, `treatments`, `head`. `guardianWalkReduction` (`species-husbandry.ts:349-370`) reads only `guardianWalkYearIndex/Day` and control `conditionPct` — no health/head input. This is the defect.
- **Observation / alert.** `herdHealthAlerts`, `predationAlerts`; `get_herd_status` enabling tool at `observe-alerts.ts:1109`.
- **Ledger / NAV settlement.** Vet fees post; no dog receivable; NAV health rescale via `livestockNavValueCents`.
- **Exact source symbols.** `livestock-health.ts:33`; `livestock-disease.ts#advanceHerdDisease`; `livestock-welfare.ts:88`; `predation.ts:568-583,349-370`; `species-husbandry.ts:349-370`; `labor-system.ts:600`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-03 (dead/unhealthy dog still protects). See `findings-and-fixes.md`.
