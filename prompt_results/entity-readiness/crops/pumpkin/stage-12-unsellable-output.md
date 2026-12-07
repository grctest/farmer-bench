# Stage 12 — Unsellable and failed output

**Stage question:** When a pumpkin lot fails the contract gate, is rejected for bruising/immaturity, is chilled below 10 °C, rots, or is frost-damaged, is the fallback defined and does a rejected lot become a zero-payable disposal rather than cash?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | sale outlets + disposal path |
| Reachable | PASS | source-verified | refusal can occur on any outlet |
| Executed | PASS (source) | source-verified | refusal returns zero price and a disposal record |
| Effective | PASS | source-verified | no caller grade/price can clear a persisted refusal |
| Observable & recoverable | PASS | source-verified | refusal code + reason + enabling tool |
| Settled & durable | PASS | source-verified | once-keyed disposal ledger entry, lot removed |
| Repeatable & economical | PASS (source) | source-verified | idempotent once-key |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Crop-explicit refusal matrix | `src/farmbench/engine/crop-quality.ts:2245-2360` (`cropQualityRefusal`) | source-verified | PASS |
| Refusal evaluated inside shared settlement | `src/farmbench/engine/market-sale-paths.ts:522-560` | source-verified | PASS |
| Persisted refusal cannot be cleared by a caller label | `src/farmbench/engine/market-sale-paths.ts:95-107` (`withPersistedRefusalReason`), `food-safety.ts:600-612` (`LOT_OUTLET_OVERRIDE_KEYS`) | source-verified | PASS |
| Refused lot pays zero and carries one disposal cost | `src/farmbench/engine/food-safety.ts:620-658` (`refusedLotDisposal`), `:660-700` (`disposeRefusedLot`) | source-verified | PASS |
| Hard stop for no-contract pumpkin | `src/farmbench/engine/market-sale-paths.ts:112-130` (`noContractRefusal`), `:572-577` | source-verified | PASS |
| Contract fallback factor 0.8 | `src/farmbench/engine/timing-curves.ts:1111` | source-verified | PASS |
| Invariants hold after disposal | `src/farmbench/engine/state/invariants.ts:117` (`assertStateInvariants`) | source-verified | PASS |

## Trace

Any sale outlet → `settledLotPriceCents` → `cropQualityRefusal` (for dry bean: moisture > 22, splits/FM; for barley: DON/malting; pumpkin carries no moisture refusal) and/or `contractSaleMode === 'no_contract'` (pumpkin without a signed buyer) → returns `priceCentsPerUnit: 0` + `refusal` + `disposal` → handler posts no income → `disposeRefusedLot` posts a once-keyed losses/cash entry of 2,500¢ and removes the lot → invariants re-checked.

## Source-verified specifics

- A refused lot never falls through to a weaker outlet with a premium: the refusal is returned by the shared settlement function that every outlet calls.
- For pumpkin, the strict contract set makes "no signed buyer" a hard refusal (`no_contract`), matching stage 12's "hard stop where nothing can be sold".
- `CONTRACT_FALLBACK_FACTOR = 0.8` is used at harvest valuation, but a strict-crop lot cannot realise that value at sale without a buyer (see PK-01).

## Gaps

- The unreachable 0.8 fallback value for strict crops is a bookkeeping/observability inconsistency, not a money mint: the lot still cannot be sold for cash. Folded into PK-01.
- There is no re-conditioning path for a rotten/chilled pumpkin lot (no re-grading back to sound); the only outcomes are discounted sale or disposal. This is consistent with biological reality but leaves the agent a narrow recovery path.
