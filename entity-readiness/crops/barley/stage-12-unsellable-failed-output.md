# Stage 12 — Unsellable and failed output

**Verdict: Partially functional.** The 15% severe-moisture gate rejects a wet lot with a drying enabling tool; out-of-band protein/moisture/germination/quality falls back to `feed`; `MALTING_SPEC_REQUIRED` rejects a claim without a persisted spec; night shrink removes bushels and value. There is no hard DON/mycotoxin hold on malting (B-02), the 0.8 no-contract fallback is unreachable for barley (B-04), and the severe gate is not applied by every outlet (B-03). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Severe-moisture rejection + recovery | `markets-tool-sell-spot.ts:304-327` (`ELEVATOR_REJECTED`, `enablingTool: manage_storage`, `action: dry_batch`) | source-verified | Observable/recoverable |
| Malting spec failure → feed | `crop-quality.ts#maltingBarleyQuality:742-757`; `crop-completion.ts:981-993`; `markets-specialty.ts:1181-1209` | source-verified | Effective |
| Missing spec rejected, not paid | `MALTING_SPEC_REQUIRED` `markets-specialty.ts:1144-1164,1186-1209`; `specialty-contracts.ts#maltingContractClaimStatus:421-431` | source-verified | Executed |
| Feed-grade spot sale fallback | GRADE_DISCOUNTS feed 0.12 (`market-sale-paths.ts:31`) and grade-based lot value | source-verified | Effective |
| `CONTRACT_FALLBACK_FACTOR = 0.8` | unreachable for barley (B-04) | source-verified | Gap |
| Drying/reconditioning | `dryGrainLot` `drying.ts:334+`; `estimateDrying`, `planDryerBatch` `registry/storage.ts:416,888` | source-verified | Executed |
| Diversion to feed | grade `feed` lot priced by all outlets via settled truth | source-verified | Effective |
| Hard stop vs cash mint | `sellSpotLot` safe-integer and quantity guards `markets.ts:674-718`; caller price ignored; graded lot consumed once | source-verified | Executed |
| Mycotoxin/DON hold | mycotoxin downgrade in two outlets only (B-03); no DON lot field (B-02) | source-verified | Gap |
| `assertStateInvariants` prevents double sale/corruption | `tick.ts:103`, `invariants.ts` | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema.** `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `manage_storage` (`dry_batch`, `store`), `enter_bin`, `sample_lot`, `get_inventory`; malting claim accepts only persisted `harvestReport` values — caller `proteinPct`/`moisturePct`/`germinationPct` are appended to `ignoredArgs` (`markets-specialty.ts:1139-1142`).
- **Registration/availability predicate.** Market/storage domains with phase windows; no caller-controlled gate override; `MALTING_SPEC_REQUIRED` and `ELEVATOR_REJECTED` are domain rejections (`tool-codes.ts`), not harness errors.
- **Handler.** `sell_spot` returns `ELEVATOR_REJECTED` before consuming inventory; `settle_specialty_contract` returns `MALTING_SPEC_REQUIRED` with `settlementCents: 0`, spec band and enabling tool; `maltingBarleyQuality` returns `feed` + valueFactor 0.65–0.80 on spec failure; `dryGrainLot` moves moisture safely.
- **Engine mutation.** No mutation on rejection (`state` returned unchanged); successful dry/transfer mutates lot moisture/value/structure; malting/failed settlement consumes inventory once and posts cash.
- **Scheduler/Night caller.** Night shrink and wet clocks (`market-system.ts:233,326-354`) can make a previously saleable lot unsaleable before the agent acts; `advanceStoredCropQuality` night pass.
- **Persisted state + invariants.** Lot quantity/value safe integers, `harvestReport` spec persisted, `lotHoldUntilTick`/`quarantined` seams available for holds (`storage-state.ts:50-58`) but **not used for DON**; invariants guard ledger balance and inventory bounds.
- **Observation/alert.** Rejection codes carry `enablingTool` and `targetMoisturePct`; `get_malting_n_guidance` publishes the spec band; `binSafetyStatus`/mycotoxin readouts warn before spoilage.
- **Ledger/NAV settlement.** Rejected actions post no cash; feed fallback posts reduced cash via settled truth; night spoilage removes value from inventory/NAV; no mint path from caller price.
- **Exact source symbols.** `markets-tool-sell-spot.ts:304-327`; `markets-specialty.ts#maltingContractClaimStatus:416`, `#MALTING_SPEC_REQUIRED:1144,1186`; `crop-quality.ts#maltingBarleyQuality:720`; `timing-curves.ts#CONTRACT_FALLBACK_FACTOR:822`; `drying.ts#dryGrainLot:334`; `markets.ts#sellSpotLot:654`; `market-sale-paths.ts#GRADE_DISCOUNTS:22`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gaps carried forward

B-02 (no DON hold), B-03 (severe gate outlet parity), B-04 (0.8 unreachable). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
