# Stage 12 — Unsellable and failed output

**Stage question:** When a dry-bean lot fails the 22% severe gate, draws a sample grade on mycotoxin suspicion, is docked for splits/FM or rejected at the elevator, is the fallback defined (spot haircut, 0.8 contract fallback, re-drying if possible, feed diversion, hard stop) and can a rejected lot never become cash?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | sale outlets + disposal |
| Reachable | PASS | source-verified | refusal can occur on any outlet |
| Executed | PASS (source) | source-verified | refusal returns zero price + disposal |
| Effective | PASS | source-verified | caller grade/price cannot clear a refusal |
| Observable & recoverable | PARTIAL | source-verified | refusal code given; no re-drying recovery path |
| Settled & durable | PASS | source-verified | once-keyed disposal ledger entry |
| Repeatable & economical | PASS (source) | source-verified | idempotent once-key |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Refusal matrix | `engine/crop-quality.ts:2245-2360` | source-verified | PASS |
| Refusal inside shared settlement | `engine/market-sale-paths.ts:522-560` | source-verified | PASS |
| Persisted refusal can't be cleared by caller | `market-sale-paths.ts:95-107`; `food-safety.ts:600-612` | source-verified | PASS |
| Zero payable + one disposal cost | `food-safety.ts:620-658`; `disposeRefusedLot` `:660-700` | source-verified | PASS |
| Mycotoxin sample grade | `engine/drying.ts:856` (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`), `:1063`; `crop-quality.ts` risk readout | source-verified | PASS |
| Grade aging after storage | `crop-quality.ts:1440-1450` (`grainGradeAfterStorageDays`) | source-verified | PASS |
| No-buyer 0.8 fallback (non-strict dry bean) | `timing-curves.ts:1061`, `:1111`; `market-sale-paths.ts:572-577` | source-verified | PASS |
| Re-drying / reconditioning recovery | `tools/registry/storage.ts:822-830` rejects the lot | source-verified | **GAP** |
| Invariants after disposal | `state/invariants.ts:117` | source-verified | PASS |

## Trace

Any outlet → `settledLotPriceCents` → `cropQualityRefusal` (>22% moisture, splits, FM, DON, malting) → zero price + refusal + `disposal` → no income posted → `disposeRefusedLot` posts 2,500¢ losses/cash once and removes the lot → invariants.

## Source-verified specifics

- A no-buyer dry-bean lot is *not* refused (non-strict), so it can still settle at 0.8x; only quality/severe-moisture refusals are hard.
- Mycotoxin suspicion can push a lot to sample grade through the shared readout (`sampleGradeSuspected`).

## Gaps

- A wet (>22%) or high-splits lot has no re-drying/reconditioning recovery because `dry_batch` refuses pound lots (DB-01). The only outcomes are discounted sale below the refusal thresholds or disposal. This is a consequence of the storage gap, recorded here as a recovery-path limitation rather than a separate numbered finding.
