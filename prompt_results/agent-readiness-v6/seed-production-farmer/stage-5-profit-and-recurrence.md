# Stage 5 — Profit and recurrence

## Scope and verdict

Seed-lot revenue should settle through the specialty path rather than a grain default, survive a second seed year, and hold invariants.

**Verdict: Not functional (source-verified).**
- Exposed: the sale surfaces (`sell_spot`, `settle_specialty_contract`, `sell_direct`, `haul_load`, `manage_storage`) are registered; no seed sale surface exists.
- Reachable: a seed lot can be bought and planted; the produced output is a grain lot.
- Executed: the specialty settlement handler runs, but the identity gates block the premium path for grain; and attempts to sell a seed lot are refused at the shared gate.
- Effective: **no.** (1) A crop grown from an approved seed SKU harvests as `productId = stand.cropId` — there is no certified-seed output or conditioning step (SP-C1). (2) `byproductSaleGate` refuses every seed product id with `NOT_SELLABLE`, so no outlet sells seed and a seed lot is stranded in inventory (SP-C1). (3) The only premium path for a seed-programme crop is the IP/specialty grain contract, and that is blocked by the unsatisfiable cleanout gate (SP-C2) and the later identity evidence loss (SP-04).
- Observable / recoverable: the field readout publishes an advisory seed-production contract quote (`landRightsAdvisory.seedProductionContractQuoteCents`), a number with no settlement path (SP-11).
- Settled / durable: no seed revenue settles; NAV carries seed lots at book value only.
- Repeatable / economical: a second seed year can repeat the purchase/plant/harvest cycle but never produces a seed product; there is no seed-production scenario or counterfactual lens (SP-12).

## Evidence matrix

| Loop element | Exact source | Evidence class |
|---|---|---|
| Harvest output | `harvestToInventory` `src/farmbench/engine/harvest.ts:828` (`productId: input.cropId`); whole-field lot `L-${order.id}` at `crop-completion-harvest.ts:1493`; zonal lot `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}` at `crop-zones.ts:1480` | source-verified |
| Seed output writers | `mintOrderedSeedLot` `input-market.ts:541` (orders); `applyPlaybookAssetEffect` `emergency-response.ts:194-218` (replant order, `seedLot:{lotKey}`); `relicenseSeedLot` `input-market.ts:528` | source-verified |
| Sale refusal | `byproductSaleGate` `src/farmbench/engine/diversified-enterprises.ts:332` (`NOT_SELLABLE` for `isSeedProductId`) | source-verified |
| Refusal callers | `lotSettlementGuard` `settlement-guard.ts:87`; `markets-specialty.ts:929`; `market-system.ts:1731`; `market-channels.ts:509` | source-verified |
| Seed sale tool | none in `TOOL_REGISTRY` (only `relicense_seed` and `get_seed_population_guide` match `seed`) | source-verified |
| Post-harvest conditioning | `postharvest.ts` grades lots, does not mint `SeedLotState` (only carries `seedLotId` through) | source-verified |
| Premium settlement | `settle_specialty_contract` `markets-specialty.ts:820`; `specialtyIdentityGates` `specialty-contracts.ts:1208`; `IDENTITY_GATES_FAILED` early return `markets-specialty.ts:1297` | source-verified |
| Cleanout gate | `deriveIdentityRecord` `markets-specialty.ts:293-327` scans plant/harvest machine ids; `cleanoutHoursRequired` `specialty-contracts.ts:255`; `registerSprayer` restrict `sprayer-hygiene.ts:245` to spray-capable machines; `cleanSprayer` `:640` returns `alreadyClean` without stamping | source-verified |
| Advisory quote | `seedProductionContractCents` `parcel-transfers.ts:302`; exposed at `observability.ts:661` as `seedProductionContractQuoteCents`, `advisoryOnly: true`, `noLedgerPosting: true` | source-verified |
| Ledger / NAV | Speciality settlement `postSpecialtySettlement` posts to `cash`; NAV `collectRawSums` `scoring.ts:852` includes inventory at `lot.valueCents` (seed lots included) | source-verified |
| Repeat/harness | `SCENARIOS` `scenario-library.ts:67` (no seed-production scenario); `COUNTERFACTUAL_LENSES` `lifecycle-drivers-environmental.ts` (no 99- lens) | source-verified |

## End-to-end loop walk

1. **Buy seed** (`order_input`): mints a certified `seed-corn` lot with `SeedLotState`, `specialtyIdentity.approvedSkuId = 'seed-corn'`, `cash`/`prepaid_expenses` posting.
2. **Plant** (`plant_field` + `start_work_order`): consumes the seed lot; stand records `seedLotId`; seed cost debits cash (or no cash if the lot came from inventory).
3. **Grow / harvest** (`harvest_field`/scheduler): produces a **grain** lot `productId: 'corn'` (or other crop). Nothing on the output says "seed", and no `SeedLotState` is minted.
4. **Try to sell as seed**: `sell_spot`/`settle_specialty_contract` call `lotSettlementGuard`/`byproductSaleGate`; `isSeedProductId('seed-corn')` → `NOT_SELLABLE` (`enablingTool: 'order_input'`). The only seed-related lot in inventory is the unconsumed purchase lot, which is refused by design.
5. **Try the grain premium path** (sign `ip_corn`, file documents, `sample_lot`, `settle_specialty_contract`): `deriveIdentityRecord` cannot count planter/combine cleanout evidence because `registerSprayer` refuses non-sprayer machines and `cleanSprayer` returns `alreadyClean` for a clean machine, so `cleanoutHoursLogged` (≤ bin count) is below `cleanoutHoursRequired` (2 × machine count + bin count) → `IDENTITY_GATES_FAILED` (`failed: ['cleanout', …]`). If the seed lot was fully consumed at planting, `approvedSku` and `offType` fail too (SP-04).
6. **Result**: no seed revenue; the only realised crop revenue is commodity grain sold through `sell_spot`, which does not depend on the seed identity at all. The seed-production price in the field readout is advisory and cannot be contracted.

## Gate check

| Gate | Result |
|---|---|
| Exposed | Partial (no seed sale or conditioning tool) |
| Reachable | Partial (seed purchase/plant works; seed output does not exist) |
| Executed | Partial (specialty settlement runs but cannot pass) |
| Effective | Fail (SP-C1, SP-C2, SP-04) |
| Observable / recoverable | Fail (advisory seed-production quote with no path; SP-11) |
| Settled / durable | Fail (no seed revenue; seed inventory stranded) |
| Repeatable / economical | Fail (no repeatable seed enterprise; SP-12) |

## Post-remediation status (2026-12-31)

See `findings-and-fixes.md#implementation-status` and `verification.md#post-remediation-verification-2026-12-31`. The original stage verdict above is preserved as the pre-remediation audit record; the current implementation is functional and regression-tested.
