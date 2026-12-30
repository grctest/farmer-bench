# Stage 9 — Profit, invariants and repeatability

## Verdict

Source-wired and internally consistent; economics are positive by source arithmetic for the reachable inputs. No fixed-seed runtime season was executed, so the runtime and final-year result remain unverified.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon (1,460 ticks). Not runtime-executed.

## Evidence matrix

| Gate | Anchor | Result | Evidence |
|---|---|---|---|
| Capital | `buildProcessingLine` debits `structures` 6,800,000¢ and credits `cash` | Build is NAV-neutral (asset vs cash) | source-verified |
| Per-batch economics | labour `22 min/kg × 25¢/min = 550¢/kg`; energy `540¢/kg`; total `1,090¢/kg` input; output `0.72 kg/kg`; revenue `0.72 × 3,000 = 2,160¢/kg` input | Gross margin before raw input: `1,070¢/kg` input, `96,300¢/day` at full 90 kg/day | source-verified (`value-added-processing.ts:134-153, 403, 1088-1097`) |
| Raw-cost economics | catalog `base_price` per lb converted by 2.2046: pork 75¢/lb→165.3¢/kg; meat-chicken 130→286.6; lamb 180→396.8; graded-carcass 210→463.0 | Net margin `1,070 − raw/kg`: pork ≈ 905¢/kg; chicken ≈ 783; lamb ≈ 673; carcass ≈ 607 | source-verified (`src/farmbench/catalog/data/products/livestock.json`) |
| Payback | `6,800,000 / (90 × net margin)` | ≈ 83 days (pork), ≈ 96 (chicken), ≈ 112 (lamb), ≈ 125 (carcass) at full throughput, **before** any raw-supply constraint | source-verified arithmetic |
| Spoilage exposure | 90-day shelf life; 60% haircut | A batch minted on day 1 expires on day 91 and books a 60% write-down if unsold; fully reachable in one 365-day season | source-verified (`value-added-processing.ts:299, 1010-1040, 1299-1345`) |
| Invariants | `assertValueAddedState` in the tick hub | bounds lines ≤ 6, batches ≤ 24, per-line kg ≤ 90, unique line/batch ids, monotone `batchSequence`, valid dates, boolean `spoiled`, integer cents | source-verified (`invariants-extra.ts:1030-1100`; `invariants.ts:168`) |
| NAV single count | `collectRawSums` → `structureNavBasisCents` | line structure counted once in `structures`; `valueAdded.lines` is not a second NAV bucket | source-verified (`scoring.ts:884-895`) |
| Ledger invariants | `postLedgerEntry`/`postOnceKeyedLedgerEntry`, `accountBalanceCents` | build, process, write-down and disposal all balance; once-keys on cost (`VALUE-ADDED-COST:<batch>`) and disposal | source-verified |
| Repeatability (second season) | no year-rollover reset of `valueAdded` | lines, batches, `batchSequence` and shelf-life ordinals persist across the year boundary; a second build still refuses `ALREADY_INSTALLED` | source-verified |

## Source-derived year reconciliation (not a runtime result)

| Item | Per full day (90 kg input) | Per 365-day season |
|---|---|---|
| Output kg (90 × 0.72) | 64.8 kg | 23,652 kg |
| Gross revenue (3,000¢/kg) | 194,400¢ | 70,956,000¢ |
| Labour (90 × 550¢) | 49,500¢ | 18,067,500¢ |
| Energy (90 × 540¢) | 48,600¢ | 17,739,000¢ |
| Transformation cost | 98,100¢ | 35,806,500¢ |
| Net before raw input | 96,300¢ | 35,149,500¢ |
| Capital charge | — | 6,800,000¢ |

These figures assume the 90 kg/day capacity is filled every day and ignore raw-material supply, spoilage and the 24-batch cap. Raw supply is the real constraint: 90 kg/day of meat requires a large, continuously culled/collected herd, so a realistic season is supply-limited, not capital-limited. A batch produced on day 1 and held 90 days loses 60% of its booked value, which is the main downside of the "hold for a better price" strategy.

## Technical support vs economics

- **Technical support:** all seven gates of the curing loop have live source paths: build, process/mint, Night spoilage, sale gate/price, observation, invariants/NAV and persistence. The open defects are quality/pricing and error-classification (F-01..F-10); none removes the core loop.
- **Economic result:** positive gross margin by source arithmetic on any reachable raw meat input, with a payback of roughly 3–4 months at full capacity; this is a source-derived estimate, not a runtime-probed season result.

## Findings

- F-02 (High) affects the headline margin: a downgraded source lot is paid at the full 3,000¢/kg at both outlets, so the realised margin on cheap, downgraded raw material is higher than the table above (and the documented premium guarantee does not hold).
- F-01 (Medium): the reachable raw inputs are limited to the four lb-priced meat products.
- F-05/F-07/F-08: recovery and retry friction in the sale/process loop.

