# Stage 1 — Orientation

## Question

Does status expose the coverage ladder, producer premium, projected price, APH basis and the claim deadline before purchase?

## What works

`get_insurance_status` is a phase-agnostic read registered by `src/farmbench/tools/registry/observe.ts#observeToolEntries` and available before any policy exists. Its response is built unconditionally from `RMA_CROP_PROFILES`: `coverageBasis.coverageLadder` publishes the 65/75/80/85 levels, each `quotes[]` row carries `projectedPriceCentsPerBu`, `harvestPriceCentsPerBu`, `aphBuPerAcre`, `premiumCentsPerAcreByCoverage` and `guaranteeBuPerAcreByCoverage`, and the note states how APH is selected. The same response publishes `rmaDeadlines` from `RMA_INSURANCE_DEADLINES` (sales closing, acreage report, premium due and Dec 10 cutoff) and the adjuster service descriptor with its expected tools.

This is enough for an agent to price the coverage ladder and identify the key purchase and claim dates before writing a check. The docs match the source intent: `lat.md/information-programs.md#Insurance` says enrollment derives APH, price, premium, subsidy and RMA deadlines from `RMA_CROP_PROFILES`, and `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` documents the 4–10-year APH window.

## Gaps

1. **No structured notice window or final-planting date.** `rmaDeadlines` exposes only four run-day deadlines. `noticeOfLossDays` (3), `adjusterHoldDays` (7) and crop-specific `finalPlantingDay` are absent from the structured status payload, although the tool description mentions the 72-hour report rule and the policy write path shows final planting day after enrollment. An agent must infer those terms from prose or after buying.
2. **APH provenance is not reliable for short histories.** `coverageBasis.policies[].aphSource` uses `policy.aphHistoryYears ?? history.length`, so a policy enrolled with 1–3 prior harvests is reported as `harvest_history` even when the APH came from the catalog fallback. See [stage 3](stage-3-aph-basis.md) and finding F-03.

## Live caller chain

`get_insurance_status` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`) → `RMA_CROP_PROFILES` (`src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`) + `RMA_INSURANCE_DEADLINES` (`src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES`).

## Status

- Evidence class: `source-verified`, with the pre-purchase payload checked in the seed-1 probe in [verification.md](verification.md).
- Outcome: **Works in substance; orientation is incomplete on notice/final-planting details and misleading on short-history APH provenance.**

