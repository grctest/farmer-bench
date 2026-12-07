# Stage 12 – Unsellable and failed output

**Stage question:** When a sorghum lot fails the 18% severe gate, draws sample grade, loses a contract or is rejected, is there a defined fallback (spot haircut, contract fallback, drying, feed/manure, hard stop) that never mints cash or sells a lot twice?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – sell/dry/dispose paths | source-verified |
| Reachable | Pass – any lot state reaches a decision | source-verified |
| Executed | Pass – refusal matrix runs before ticket | source-verified |
| Effective | Pass – severe moisture → sample; no cash mint | source-verified |
| Observable & recoverable | Pass – refusal reason and disposal surfaced | source-verified |
| Settled & durable | Pass – invariants hold after refusal | source-verified |
| Repeatable & economical | Pass – no double sale (stand cleared) | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Severe moisture → sample grade | `market-sale-paths.ts:474-520` (`settledLotPriceCents`) | SV | enforced |
| Crop refusal matrix | `crop-quality.ts:cropQualityRefusal`; consumed in `settledLotPriceCents` | SV | hard refusal pays zero |
| Contract fallback factor 0.8 | `timing-curves.ts:1111`; re-exported `market-sale-paths.ts:339` | SV | 0.8 |
| Contract settlement mode | `crop-completion-harvest.ts:736-742`; `contractSettlementMode` | SV | persisted |
| Unsellable disposal | `food-safety.ts` (`refusedLotDisposal`); `UNSELLABLE_CROP_CODE` | SV | defined |
| Invariants | `state/invariants.ts:117` (`assertStateInvariants`) | SV | live |
| No double credit | soybean-style stand clear; sorghum lot removed on sale | SV | non-destructive |

## Trace

Sale attempt → `settledLotPriceCents` resolves severe moisture/mycotoxin/refusal → if refused, returns zero or disposal route (no cash) → `assertStateInvariants` after the action → observation publishes `contractSettlementMode: 'spot_fallback'` when relevant (`observe.ts:473`).

## Source-verified specifics

- A caller grade label cannot clear a persisted refusal; severe moisture above 18% forces sample grade inside `settledLotPriceCents`.
- `CONTRACT_FALLBACK_FACTOR = 0.8` is the documented haircut when no buyer is signed.

## Gaps

- Feed/manure diversion magnitude and the exact hard-stop path were read at the function level, not executed.
