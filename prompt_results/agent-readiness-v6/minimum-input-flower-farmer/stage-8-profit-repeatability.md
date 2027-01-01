# Stage 8 — Profit and repeatability

**Prompt scope:** reconcile cheap seed, saved input spend, hand labour, spoilage and lower grade/price
into cash and NAV; repeat a second low-input cycle; test guard paths; keep technical support separate
from economic viability.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; not re-probed) |
| Ruleset id | `realism_v1` |
| Opening scenario | canonical `createOpeningState`: F-001 40 ac, cash 10,000,000c |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks / 1 crop year |

## End-to-end trace (complete)

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Registration | `get_flower_enterprise_budget` (markets, `*`), `settle_florist_demand` (markets, `M/A/E`), `get_financial_report` (finance), `get_observation` (observe) | `src/farmbench/tools/registry/diversification.ts` (L633); `market-channels.ts`/`markets.ts`; `registry/finance.ts` | source-verified |
| Handler — budget | `flowerEnterpriseBudget(state, cropId, yearIndex)` aggregates ledger-settled bunch revenue and the per-crop cost stack (labour, cooler, packing, cull loss) with posting-id provenance; the shared cooler pool is allocated by bunch activity | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (L808), `#flowerEnterpriseObservation` (L944) | source-verified |
| Cash / NAV | `postLedgerEntry` is the single posting authority; `computeNav` sums cash + inventory + structures (cooler included) + machinery etc.; `scoreFarmRun` compares opening vs terminal NAV, chooses holding vs forced-liquidation basis and forces the liquidation basis on bankruptcy | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` (L1141), `#scoreFarmRun` (L1408) | source-verified |
| Repeat cycle — cuts | `cutsThisYear` persists across cuts within the year; a non-final cut resets the stand to `planted` with quality 1; the final cut clears the stand and writes `withFieldHistoryOncePerCropYear` once | `crop-completion.ts#applyFlowerHarvestCompletion` (L1620-1670); `flower-contract.ts#FlowerCuttingState` | source-verified |
| Repeat cycle — season | a second season replants the same field (rotation memory via `fieldHistory`); `stand_life_years: 1` means the stand is annual and must be replanted; `withFieldHistoryOncePerCropYear` prevents duplicate history rows | `crop-completion.ts`; `catalog/data/crops/cut_flowers.json` | source-verified |
| Guard paths | cooler missing/failed (`COOLING_REQUIRED`), cooler capacity (`COOLER_FULL`), cut outside window/cycle exhausted (`CROP_NOT_MATURE`, completion `TypeError`), crew absent (`HAND_HARVEST_CREW_REQUIRED`), cut shift cap (`OPERATOR_EXHAUSTED`), PPE (`PPE_REQUIRED`), caller price/grade ignored, lot already graded (`ALREADY_GRADED`), expired graded lot (`EXPIRED_PRODUCT`), lien (`SALE_REQUIRES_LIEN_RELEASE`), capacity (`CAPACITY_EXCEEDED`) | all cited above | source-verified |
| Persisted state & invariants | `assertHistoryAndGradedLots` (unique inventory ids, field-history cap 4, monotonic year), `flowerCutLabour` unique keys, flower stand `flowerCutting`, `validFlowerQuality` | `src/farmbench/engine/state/invariants.ts` (L154); `invariants-extra.ts` (L2619, L3551); `invariants-advanced-systems.ts` (L351); `invariants-sensing-marketing-water.ts` (L201) | source-verified |
| Observation / alert | `get_observation` publishes the flower-enterprise view (margin, cull share, enabling tools); expiry alerts carry lot ids; the terminal observation drives the recap | `observe-views.ts` (L7973); `observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | revenue posts at the sell ledger; cooler capital posts once; cooler operating cost posts once per day; cut labour posts once per crop-year-cut; spoilage write-down posts once | `ledger.ts#postLedgerEntry`; `infrastructure-assets.ts#postFlowerCoolerOperatingCost`; `postharvest.ts#advancePostharvestNight` | source-verified |

## Reconciliation of the minimum-input stack (source-derived, 1 acre)

| Flow | Amount | Source |
|---|---|---|
| Seed (cheapest variety) | −349,200c | `seed.json` 8c/seed × 45,000 × 0.97 |
| Flower cooler capital | −400,000c | `FLOWER_COOLER_CAPITAL_CENTS` |
| Cooler operating (122 days) | ≈ −208,620c | 1,710c/day |
| Custom cut crew (4 cuts) | −192,000c | 48,000c/ac × 4 |
| `flower_grading` bench (optional) | −350,000c capital + ~130.6c/bunch labour vs 97.5c premium → net negative at 650c base (MF-12) | `POSTHARVEST_LINES.flower_grading` |
| Spoilage write-down | variable (60% of lot value per expired graded lot) | `SHELF_LIFE_SPOILAGE_SHARE` |
| Saved inputs (N + 2 sprays) | +14,325c vs high-input | `fertilizer.json`, `crop_protection.json` |
| Revenue | ≈ (harvested bunches) × (650c × grade × 1.18 standing) | `directSalePriceCents` |

Even at a modest yield the loop can clear these costs, but this is **source arithmetic, not an
executed result**. The number the audit can state with confidence is that the *cost-saving* that
defines the persona is small relative to the mandatory cooler and seed outlay.

## Technical support vs economic viability

| Question | Answer | Class |
|---|---|---|
| Does a source path exist for the full loop without a cooler? | **No** — insertion point blocked (MF-01) | source-verified |
| Does a source path exist with a cooler? | Yes — seed → seed-order → plant → cut → grade → hold → sell → ledger/NAV | source-verified |
| Do guard paths fail safely? | Yes — coded refusals, no state corruption; `COOLING_REQUIRED` returns state unchanged | source-verified |
| Is the persona's cost lever material? | **No** — ≲1.5% of the one-acre stack | source-verified arithmetic |
| Did a fixed-seed 365-day run reach a terminal state? | **Not re-probed** | — |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Cheap seed reconciles into cash/inventory | yes — `order_input` debit + inventory | source-verified |
| Saved input spend reconciles | yes — no fertilizer/spray ledger debits | source-verified |
| Hand labour reconciles | yes — `bookCustomCrew` cash + `postFlowerCutLabour` accrual | source-verified |
| Spoilage reconciles | yes — once-keyed 60% write-down | source-verified |
| Lower grade/lower price reconciles | yes — grade discount × channel premium at settlement | source-verified |
| Second cycle possible | yes — annual stand + 4 cuts/year + replant | source-verified |
| Invariants survive a tick/phase/year | yes by inspection; not executed | source-verified |
| Fixed-seed terminal state reached | **not re-probed** | — |

## Status

### Current status (post-remediation)

- **Technically functional.** The low-input loop repeats through the ambient tier with explicit
  holding mode, hand labour and one graded shelf-life clock. Economic profitability remains
  unclaimed because no fixed-seed 365-day run was executed.

### Pre-remediation snapshot (2026-12-29)

- Evidence class: `source-verified` only.
- Runtime probe: not performed.
- Outcome: **partially functional** — technically repeatable once a cooler is built; the persona's
  economic premise is unsupported by source arithmetic.
