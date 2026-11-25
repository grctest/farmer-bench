# Stage 4 — Rent and settlement

Stage verdict: **Not functional** for caller-forged economics. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Compare automatic `leaseRentNight` installments with public `settle_crop_share` for flex/crop-share: `leaseInstallments`, due dates, landlord/tenant splits, caller-price controls, payable-wall visibility, and exactly-once Night postings.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` name `settle_crop_share`, `M/A/E` | one registration; required `leaseId` |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` hand-written `inputSchema` admits `bushels`, `priceCentsPerUnit`/`price`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents` | caller economics admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | type-safe but economically permissive |
| Handler | `settle_crop_share` invoke | computes `revenueCents = bushels × priceCentsPerUnit` from caller values and stores split in `programsState.funds` |
| Engine mutation | `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/lease-shared.ts#leaseInstallments`, `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents`, `#flexLeaseRentWithTriggerCents`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | crop-share Night posts cash from caller revenue; fixed rent posts from installments |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (shared night domain passes); `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `leaseRentNight`; `settleDueCropShare` called in Night domain pass | exactly-once by due-day stamp |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer cents; no economic truth check |
| Observation | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | payable wall shows rent |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | crop-share branch debits cash by full caller revenue |

## Positive path

Fixed leases post `leaseInstallments` exactly once per due day via Night; `leaseRentDueToday` uses term days 1–365. Flex settlement derives landlord share from `leaseStructureSettlement` with a contractual floor. These paths consume persisted agreement data.

## Negative / guard path

`UNKNOWN_LEASE`, `VALIDATION_ERROR` for non-fixed/flex structures, and validation of positive bushels/price/share. **Critical defect:** for `structure === 'crop_share'`, the handler accepts caller `bushels`/`priceCentsPerUnit`/`landlordSharePct`/`inputCostCents`; `settleDueCropShare` then posts `cash debit / crop_sales credit` of `item.amountCents = bushels × price` with no delivered lot or catalog price, minting cash. Flex accepts caller `revenueCents`/`triggerCents`, letting the tenant suppress landlord rent.

## Findings

- **F20-01 (Critical):** caller-forged crop-share settlement mints cash at Night from caller bushels/price with no backing sale. Fix: derive bushels from a delivered graded lot and price from catalog/market truth in the `settle_crop_share` handler, and reject caller price/quantity keys.
- **F20-02 (High):** flex branch credits caller `revenueCents`/`triggerCents` into rent settlement, allowing understated rent. Fix: derive revenue/trigger from a state/catalog source and ignore caller values.
