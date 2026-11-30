# Gate 08 — Valued and refused correctly — corn

Gate statement: every corn outlet consumes the same persisted grade, moisture, mycotoxin, and safety truth; no caller label upgrades a lot.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Spot/elevator/direct/donation/feed outlets (`sell_spot`-family, haul/delivery tools in `src/farmbench/tools/registry/logistics.ts`) |
| Registration/availability predicate | Channel `crop_ids` gating; grade-gated settlement per outlet |
| Handler | `src/farmbench/tools/registry/logistics.ts` settlement call sites into `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Engine mutation | None at sale: price derives from persisted lot; caller price/grade keys are ignored (lot basis capped at graded quote) |
| Scheduler/Night caller | Night spoilage `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` can only downgrade before sale |
| Persisted state | Single lot grade via `src/farmbench/engine/drying.ts#effectiveGradeForLot`; storage decay via `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`; mycotoxin via `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` |
| Observation/alert | Grade/moisture/ticket previews quote the same ladder settlement uses |
| Recovery action | Drying before sale changes persisted moisture, then price follows; no post-hoc label rescue |
| Buyer/disposal gate | `src/farmbench/engine/elevator.ts#buildSettlementTicket` ticket lines; contract fallback `src/farmbench/engine/timing-curves.ts#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR`; sample-grade refusal/discount |
| Ledger/NAV settlement | Cash/receivable posts once per lot; lot removal is single-writer so a second sale cannot double-pay |

Verdict: Pass
Evidence class: source-verified.
