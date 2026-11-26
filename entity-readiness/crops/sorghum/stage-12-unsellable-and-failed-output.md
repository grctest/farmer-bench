# Stage 12 — Unsellable and failed output (`sorghum`)

Gate result: **Partially functional**. Severe-moisture rejection, sample-grade downgrade, drying recovery and invariant guards are live for `sell_spot`, but the contract-fallback path never applies to sorghum and non-spot outlets lack the same reject gate.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| 18% severe-moisture gate rejects lot with `ELEVATOR_REJECTED` + `enablingTool: manage_storage` / `action: dry_batch` | `registry/markets-tool-sell-spot.ts:298-324` | source-verified | Observable, Recoverable |
| Mycotoxin `sample` grade at sale (risk ≥50) | `markets-tool-sell-spot.ts:381-393`; `drying.ts#mycotoxinRiskIndex:565` | source-verified | Effective |
| Storage grade aging to `sample`, drying regrade (US No.2/3 cap) | `crop-quality.ts#grainGradeAfterStorageDays:900`, `#grainGradeAfterDrying:889` | source-verified | Effective |
| `contractSettlementMode` / `CONTRACT_FALLBACK_FACTOR = 0.8` used at harvest | `timing-curves.ts:813-822`; `crop-completion.ts:952-955` | source-verified | Effective |
| **Sorghum is NOT in `CONTRACT_GATED_CROPS`** → mode `'contract'`, factor 1 always | `timing-curves.ts:798-803,813-818` | source-verified | Effective |
| Failed stands are stamped `stage:'failed'`, no phantom lot; `ZONE_FAILED` per zone | `agronomy.ts:1223-1236`; `lat.md/tool-domains#Work-order tools` | source-verified | Settled |
| `bin_entry` lot validation prevents state corruption on unknown lot | `src/farmbench/engine/bin-entry.ts:51,77`; `registry/operations.ts:476`; CHANGELOG committed-artifact | source-verified | Reachable, Settled |
| `assertStateInvariants` guards persisted reads/commits | `invariants.ts:89`; callers `facade.ts:187,247,309`, `tick.ts:103`, `snapshot-storage.ts:344` | source-verified | Settled |
| Non-spot outlets (`settle_elevator`, direct/specialty) do not apply the 18% reject gate | `registry/logistics.ts:1081-1126`; `registry/market-channels.ts:665`; `registry/markets-specialty.ts:1020-1076` | source-verified | Effective |
| Drought/frost-killed stands cannot reach a graded lot (kill gates set cumulativeQuality ≤0.02, dailyQuality 0) | `agronomy.ts:1098-1236` | source-verified | Settled |

## Full trace

1. **Public tool/action + schema.** `sell_spot` (`lotId`, `scheduleHaul`), `settle_elevator`, `manage_storage action=dry_batch/bin_entry`, `get_lot`, `sample_lot`, `sell_product` (crop redirect). Rejection payload includes `severeMoistureGatePct`, `enablingTool`, `action`, `targetMoisturePct`.
2. **Registration/availability.** Each once registered; `sell_spot` / `settle_elevator` market or logistics domain gating.
3. **Handler.** `sellSpotLot` tool checks the profile gate, computes `mycotoxinRiskIndex`, downgrades to `sample`, calls `settledLotPriceCents`, and either posts cash or returns a specific rejection. `settle_elevator` instead prices drying/shrink and still settles.
4. **Engine mutation.** On rejection: no inventory decrement, no cash. On drying: lot moisture reduced, fuel/fee posted once, grade re-evaluated. On failed stand: stand marked failed, no lot minted.
5. **Scheduler/Night caller.** Night shrink/rot and grade aging (`market-system.ts:231-349`, `agronomy.ts:1365`); `settleDueCollections`/buyer-default handling at Night.
6. **Persisted state + invariants.** `InventoryLot.grade/moisturePct/quantity`, `cropStand.stage/deathCause`, `state.finance.cashCents`; `assertStateInvariants` at every commit and persisted read.
7. **Observation/alert.** `ELEVATOR_REJECTED` with drying enabling tool; `SILO_HEATING`, `WET_HOLDING_LIMIT` notices; `get_lot` shows grade/moisture.
8. **Ledger/NAV settlement.** Cash only on accepted sale; no cash mint on rejection; NAV counts remaining inventory at graded value.
9. **Exact symbols.** `markets-tool-sell-spot.ts#sellSpotTool`, `elevator.ts#elevatorMoistureDisposition`, `crop-quality.ts#grainGradeAfterStorageDays`, `#grainGradeAfterDrying`, `timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`, `#CONTRACT_GATED_CROPS`, `bin-entry.ts#binEntryAllowed`, `state/invariants.ts#assertStateInvariants` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed:** pass for `sell_spot` rejection/recovery; partial for other outlets.
- **Effective:** partial — wet/sample lots are correctly downgraded on `sell_spot`, but the 0.8 no-buyer fallback is unreachable for sorghum and other outlets pay wet lots.
- **Observable/recoverable:** pass for `sell_spot`; recovery is `manage_storage dry_batch`.
- **Settled/durable:** pass — invariant guards prevent double-sale/cash mint.
- **Repeatable/economical:** not verifiable.

Stage verdict: **Partially functional** — failure handling exists but is outlet-dependent. Findings F-03, F-11.
