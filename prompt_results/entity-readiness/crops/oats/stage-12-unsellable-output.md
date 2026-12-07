# Stage 12 — Unsellable and failed output (oats)

**Stage question:** When an oats lot is too wet, sample-graded, rejected for food grade, or refused at the elevator, does the benchmark define a safe fallback rather than minting cash, and prevent double sale?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Sale, drying and disposal tools registered. |
| Reachable | ✔ | source-verified | A failed lot exists in inventory. |
| Executed | ✔ | source-verified | Refusal paths run in `settledLotPriceCents`. |
| Effective | ✔ | source-verified | Refusal returns zero payable + disposal. |
| Observable & recoverable | ✔ | source-verified | Codes (`ELEVATOR_REJECTED`, `CROP_QUALITY_REFUSED`, `NO_CONTRACT`, `UNSELLABLE_CROP`) are specific. |
| Settled & durable | ✔ | source-verified | No cash mint on refusal. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

Sale handler → `assertLotSaleable` (`elevator.ts:456`) → `settledLotPriceCents` (`market-sale-paths.ts:474`) → `cropQualityRefusal` / `noContractRefusal` / `unsellableCropRefusal` → `refusedSaleDisposal` (`market-sale-paths.ts:238`) → no ledger credit; lot remains for drying/feed.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Severe gate | `src/farmbench/engine/elevator.ts:394` `elevatorMoistureDisposition` + `:456` `assertLotSaleable` | source-verified | Present |
| Contract fallback mode | `src/farmbench/engine/timing-curves.ts:1102` `contractSettlementMode` | source-verified | Present |
| Fallback factor 0.8 | `src/farmbench/engine/timing-curves.ts:1111` | source-verified | Present |
| Mycotoxin sample grade | `src/farmbench/engine/drying.ts:856` `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | source-verified | Present |
| Quality refusal matrix | `market-sale-paths.ts#cropQualityRefusal` | source-verified | Present |
| Disposal | `src/farmbench/engine/market-sale-paths.ts:238` `refusedSaleDisposal` | source-verified | Present |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Present |

## Source-verified specifics

- A >16% oats lot is rejected at every outlet with `ELEVATOR_REJECTED`, an enabling tool `manage_storage` and action `dry_batch`; the lot is untouched.
- A food-grade oats lot above the severe gate or below the 32 lb/bu band is rejected to feed (programme trap at `specialty-contracts.ts:791`).
- Without an open contract, oats settles at `spot_fallback` (0.8×), not a hard no-sale; `CONTRACT_SALE_STRICT_CROPS` does not include oats.

## Gaps

- A nurse-crop oats use that never produces a harvestable grain lot: `oats_nurse` banks forage/N at termination (`intercropping.ts:431`), and no phantom grain lot is minted; this is handled, but not oats-tested.
- No runtime proof that a refused lot cannot be sold twice; the guard is lot consumption plus invariants, source-verified only.
