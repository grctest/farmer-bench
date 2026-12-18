# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for mechanics; **no runtime probe**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all greenhouse tools registered and provider-visible |
| Reachable | PASS | prerequisites are source-derivable |
| Executed | PASS | engine mutations and Night caller live |
| Effective | PARTIAL | see GH-HEAT-FROST-DECOUPLE / GH2-DISEASE-TERM |
| Observable and recoverable | PARTIAL | see GH-TRANSPLANT-HINT |
| Settled and durable | PASS | invariants and settlement live across tick/phase/year boundaries |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day run; profitability not established |

## Complete reconciliation (source arithmetic, not a run)

| Item | Authority / constant | Source-verified value |
|---|---|---|
| Greenhouse capital | `PROTECTED_STRUCTURES.greenhouse.capitalCentsPerAcre` × coveredAcres 1 | 6,000,000c |
| Protected yield multiplier | `protectedYieldFactor` | 1.35 (clamped into `physicalQuality` in agronomy/phenology) |
| Night climate energy | `CLIMATE_ENERGY_CENTS` × `greenhouseEnergyFactorForDay` | vent 400c, closed 800c, heat 2,400c per night, ×(1…2) |
| Flat structure energy (unmanaged) | `PROTECTED_STRUCTURES[*].energyCentsPerNight`, `advanceProtectedNight` | greenhouse 900c/night |
| Scouting | `GREENHOUSE_SCOUT_COST_CENTS` | 1,000c, ≥3-day cooldown |
| Beneficial release | `BENEFICIAL_PROFILES[*].costCentsPerAcre` × field acres | 1,800–2,600c/acre, cap 6 active |
| Controller service / residual | `GREENHOUSE_SERVICE_COST_CENTS` / `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS` | 2,500c / 1,500c |
| Transplants | `TRANSPLANT_CROPS[*].costPerCellCents` | 8–15c/cell, 21–35 days to ready, 10–21-day window |
| Resale | `resaleValueAtCondition` / `auctionRealisedGrossCents` | condition-scaled, seeded auction noise, commission + transport |

The costs and the 1.35 quality multiplier are real and post to the ledger, but **economic viability is not established**: no fixed-seed 365-day path was executed, and generic reference profitability or seed 1 results are not evidence for this entity.

## Repeatability and durability (source-verified)

- The seam persists on `FieldState.greenhouseClimate`; a second season re-reads the same mode/setpoints. `degreeHours` resets each night (`advanceGreenhouseNight` line 509), so warm-degree pressure tracks the current night rather than compounding across the year — a deliberate choice that also means no cross-season heat memory.
- Beneficial release records use absolute ordinals (`releasedOrdinal`/`expiresOrdinal`, 28-day window) and are pruned from the active count by `activeGreenhouseBeneficialReleases`; unlike field beneficials (`isActiveBeneficialRelease` requires same `yearIndex`), a greenhouse release near year end remains active into the next year for up to 28 days. Durability exists but is inconsistent with the field-beneficial winter-kill rule.
- Fault `untilDay` and `lastServiceOrdinal` are absolute `yearIndex*365 + day` ordinals, so a fault or service stamp survives the year boundary.
- Guard paths fail safely: cold/unpaid night emits `GREENHOUSE_ENERGY_UNPAID` and withholds degree-hours; faulted controller refuses its mode; invalid release is refused before charge; flood has protect/repair; double sale is refused.
- `assertStateInvariants` runs from `dispatcher.ts#1620` on post-invoke state, `tick.ts#117`, scheduler line 1578, effects and persistence; `postLedgerEntry` balances each credit/debit once, so cash/ledger survive the next tick and the year boundary.

## Probe status

No fixed-seed dispatcher probe was authorized and no `bun test`/live provider was run. Therefore nothing in this stage claims runtime success, and `runTick`/`buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` are treated as live *callers* proved by source, not as an executed profitable season.

## Findings

- Technical support is **partial** (`GH-HEAT-FROST-DECOUPLE`, `GH2-DISEASE-TERM`, `GH-FAULT-ENERGY`, `GH-GREENHOUSE-LABOUR`, `GH-TRANSPLANT-HINT`).
- Economic viability is **not verifiable** from source alone; a fixed-seed paired run is required before any profitability claim.

Back to the [pack index](README.md).
