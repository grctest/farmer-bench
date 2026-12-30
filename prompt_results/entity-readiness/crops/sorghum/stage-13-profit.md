# Stage 13 — Profit, invariants and repeatability

**Outcome:** partially functional (source-verified). The full cost/revenue chain and the
rotation/invariant seams are present and wired; no fixed-seed 365-day run was executed,
so economic viability is unverified rather than proven.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Seed / fertiliser / lime / crop-protection / planting / fuel / drying / freight costs | source-verified | `crop-completion.ts`, `fertilizer.ts`, `crop-operations.ts`, `crop-haul.ts`, `drying.ts` | pass |
| 70,000 seeds/ac, 100 lb/ac N, 35 L/ha planting input terms | source-verified | `sorghum.json`; `seed-populations.ts`; `fertilizer.ts` | pass |
| 450¢/bu graded sale, receivables, inventory, NAV | source-verified | `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket`; `ledger.ts#postLedgerEntry`; `scoring.ts#scoreFarmRun` | pass |
| Ledger post once / idempotency | source-verified | `ledger.ts#postLedgerEntry`; `drying.ts#dryerBatchOnceKey` | pass |
| Invariants after each tick | source-verified | `state/invariants.ts#assertStateInvariants`; `engine/tick.ts#runTick` | pass |
| Rotation memory / pathogen pressure persists | source-verified | `field-history.ts#rotationAcceptance`; `crop-quality.ts#rotationPathogenPressure` | pass |
| Stubble/residue state persists across year boundary | source-verified | `crop-operations.ts`; `soil.ts` residue handling | pass |
| Guard paths (late planting, untrafficable, broken combine, wet bin) | source-verified | `finalPlantingCoverage`, `isTrafficable`, `machinery.ts`, `drying.ts` | pass |
| Sorghum beats corn on hot/dry site (thesis check) | source-verified (mechanism) | 0.65 vs 1.3 Ky and 38 vs 30 °C ceiling; no numeric run | partial |
| Fixed-seed 365-day run / second season | not executed | no runtime probe authorised | **not verified** |

## End-to-end trace

- **Tools**: full `plant_field` → `harvest_field` → `sell_spot` path plus `manage_storage`.
- **Handler**: `registry.ts#invokeTool` → work-order completion → engine mutation.
- **Engine mutation**: ledger postings and lot state updates.
- **Scheduler/Night**: `tick.ts#runTick`; Night market/drying/storage passes.
- **Persisted state**: ledger, inventory, field history, stands.
- **Observation**: `get_observation` with financial and production readouts.
- **Ledger/NAV**: `postLedgerEntry`; `scoreFarmRun` NAV.
- **Invariants**: `assertStateInvariants` after tick.

## Findings

- **Economic viability is unverified.** No fixed-seed dispatcher probe was run
  (runtime probing not authorised). The central drought-hedge thesis is supported by
  the source arithmetic (0.65 Ky vs 1.3; 38 °C vs 30 °C upper ceiling), but it is not a
  profitability claim.
- Reported separately per the prompt: technical support is incomplete because of F-01
  through F-07; economic viability cannot be established from source alone.
