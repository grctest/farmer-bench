# Stage 1 — Orientation

Before selling, the agent needs to see the harvested lot's test weight, protein band and the quality-price schedule, plus the enabling tools that turn a band into cash. The read surface is only partly there: cash/NAV/grade and a malting-N guidance tool are live, but the base observation carries no protein, test weight or grade-price table, and the persona's two headline quality numbers are stored in `harvestReport` yet exposed by no public tool.

## What works

- `buildObservation` publishes cash, debt, NAV and a labelled `opportunities` list (up to 8, sorted by relevance) with `tool`/`label`/`requires` (`src/farmbench/engine/observe.ts#buildObservation:667`, `:45`, `:1215-1222`; `Observation.finance` at `:494-504`). [[lat.md/tool-catalog#Observation and memory]]
- A `specialty_sale` opportunity is made available when any lot is `grade === 'malting'` (or a barley lot exists) and carries `enablingTool: 'settle_specialty_contract'`; relevance 20 puts it near the top of the slice (`src/farmbench/engine/profit-opportunities.ts:323-332,518-519,525-539`). [[lat.md/agent-readiness]]
- `get_malting_n_guidance` is a live read-only tool that publishes the protein response surface, the 9–12.5% N-rate band, timing uplifts 1/1.2/1.6 and seed-lot germination with an `enablingTool: 'order_input'` when germination is unknown (`src/farmbench/tools/registry/observability.ts:1128-1213`; it calls `barleyProteinPctFromNitrogen` at `:1155`). [[lat.md/nutrient-herd-detail#Recommendations]]
- `get_nav` exposes per-lot `grade`, `moisturePct` and `valueCents` through `lotNavLines`, so an agent can distinguish a `malting` lot from a `feed` lot before sale (`src/farmbench/engine/zone-observability.ts:250-288`; tool at `tools/registry/observability.ts:797-855`). [[lat.md/tool-catalog#Observation and memory]]
- `get_specialty_terms` publishes full contract-doc text including premium and obligations (`tools/registry/markets-specialty.ts:481-525`), and `get_observation` surfaces `reputation` bands when a counterparty seam exists (`observe.ts:518-519`).

## What is broken or missing for an AI agent

- **No test weight or protein in `FieldObservation` or the field slice.** The shape has only id/acres/trafficable/soil water/temp/GDD/crop/tillage/compaction/nitrate/residue/amendment/intercrop (`observe.ts:173-190`, builder `:672-706`). The persona cannot read test weight at harvest as its brief requires.
- **The stored lot protein/test weight is invisible.** `harvestToInventory` writes `testWeight` (zoned path only) and `harvestReport.proteinPct` onto the lot (`harvest.ts:333-378`, `crop-completion.ts:1118-1120`), but `lotNavLines` omits both (`zone-observability.ts:265-280`) and no tool reads `harvestReport.proteinPct` (only the settlement path does, at `markets-specialty.ts:843-861`). [[lat.md/tool-domains#Schema fallbacks]]
- **No quality-price schedule view.** `GRADE_DISCOUNTS`, `MALTING_PREMIUM_CENTS_PER_BU` and the malting value-factor curve live only in `market-sale-paths.ts:22-37,195-196` and `crop-quality.ts:695-702`; no observation field or read tool publishes the grade→price mapping before the sale.
- Fallback schemas expose sale keys (`lot_id`/`lotId`, `priceCents`, `grade`, `priceCentsPerBu` in `input-schema-fallbacks.ts:234,260-261,329,420`), so the agent can *call* the sale tools, but that is not the same as observing the band that should drive them.

## How to fix

- Add `testWeightLbPerBu`, `proteinPct`, `grade` and a `qualityPriceSchedule` view to the observation/`FieldObservation` shape (`observe.ts:173-190,672-706`), populated from the harvested lot's `testWeight`/`harvestReport.proteinPct`.
- Extend `lotNavLines` (`zone-observability.ts:265-280`) with `proteinPct`, `testWeightPct` and `valueCentsPerUnit`, and expose it via `get_nav lots`.
- Publish `GRADE_DISCOUNTS` and the malting premium/discount constants through a `get_quality_schedule` read tool with `enablingTool: 'sell_spot' | 'settle_specialty_contract'`.

## Evidence

Source-verified: `observe.ts:173-190,494-519,667-706,1215-1222`; `profit-opportunities.ts:323-332,518-519,525-539`; `observability.ts:797-855,1128-1213`; `zone-observability.ts:250-288`; `market-sale-paths.ts:22-37,195-196`; `crop-quality.ts:665-703`; `input-schema-fallbacks.ts:234,260-261,329,420`. Fixed-seed probe for a full quality season unavailable — see folder README / F-09.
