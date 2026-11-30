# Stage 7 — Settlement and profit

**Verdict:** Fully functional. Rent, installments, term-loan service, property tax, upkeep, insurance and Night sweeps post once in fixed order; NAV reconciles all capital buckets with no land-enterprise double count.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Fixed Night order | `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `obligations-night.ts#propertyTaxNight`, `#machineryLeaseNight` | source-verified | pass |
| NAV / score / invariants | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun`; `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Ledger / observation | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `observe.ts#buildObservation` | source-verified | pass |
| No double count | `scoring.ts#navCore` excludes `landEnterprise`/`leaseRent` from `total` | source-verified + committed-artifact | pass |

## Complete trace

- **Exposed:** settlement and NAV reads registered once; no shadow ledger writer.
- **Reachable:** requires persisted obligations and catalog rates; no caller-supplied charge.
- **Executed:** fixed Night order posts interest, rent, tax, machinery lease, sweeps and covenants once.
- **Effective:** cash/receivable/debt synchronize; late-payment and covenant failure finalization are live.
- **Observable/recoverable:** `get_upcoming_obligations`, notices and bankruptcy/covenant paths disclose state.
- **Settled/durable:** snapshots survive tick/year boundary; unique ids.
- **Repeatable/economical:** a second lease/acquisition cycle posts a second (not duplicate) charge; payback **Not verifiable**.
- No open settlement finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
