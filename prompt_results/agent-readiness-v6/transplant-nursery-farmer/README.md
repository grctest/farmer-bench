# Plug-and-transplant nursery farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/102-transplant-nursery-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: functional with one Low guard gap.** Batches are bounded and
  uniquely sequenced (`src/farmbench/engine/transplants.ts#raiseTransplants`), the
  batch is consumed into a real planting work order (`#useTransplantBatch` +
  `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`),
  abandoned planting restores the batch (`restoreTransplantBatchAfterAbandonedPlanting`,
  `scheduler/index.ts:147,2380`), batch health is advanced at Night from nursery
  disease pressure (`#advanceTransplantNight`), banked onto the field, and multiplied
  into stand population at completion (`crop-completion.ts:920-935`,
  `crop-zone-commit.ts:826-846`), and frost stand failure has its own 30-65% risk
  (`water-rights.ts:1293`). F102-01 is resolved in current source. The residual gap:
  a zero-health batch can still be planted (F102-02).
- **Economic viability: not established.** No fixed-seed 365-day nursery run exists
  or was executed; plug cost, labour and lost-batch risk are not reconciled against
  the established crop's sale in any margin view.

## Index

| Document | Contents |
|---|---|
| `01-batch-identity.md` | Stage 1 - batch identity and caps |
| `02-planting-hand-off.md` | Stage 2 - batch to work order |
| `03-weather-survival.md` | Stage 3 - health, weather and stand |
| `04-alerts-and-windows.md` | Stage 4 - alerts, readiness, expiry |
| `05-economics.md` | Stage 5 - costs, cycles, margin |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 0 - Medium 0 - Low 1

## Prior finding IDs re-checked

- F102-01: **resolved in current source** - `TransplantBatchState` HAS `healthPct`
  (`transplants.ts`), `advanceTransplantNight` updates it, `useTransplantBatch` banks
  `transplantHealthPct`, and `crop-completion.ts:920-935` multiplies stand population
  by it (with a separate frost stand-failure risk). A killed plug cannot establish a
  full-value crop.
- Resolved per source notes: planting hand-off is live through
  `createPlantingWorkOrder`; `replantRecommended` counts as a failed stand;
  `TRANSPLANT_CROPS` includes flower crops.
