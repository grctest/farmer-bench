# 10 — Profit, invariants and repeatability

## Stage verdict

**Partially functional** (source-verified + source-arithmetic). The engine is
repeatable across years and survives the tick with invariants, but the
published wind quote is not metered-accurate and the 365-day economic result is
negative before counting the blocked crop acreage.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Capital 1,400,000¢/acre | `ENERGY_ECONOMICS.wind.capitalCentsPerAcre` | source-verified |
| Decommission 10% | `DIVERSIFIED_DECOMMISSION_SHARE = 0.1`; booked as a liability at conversion | source-verified |
| Wind generation | `capacityKw × PR × 8760 × windMultiplier`; condition and operating fraction applied | source-verified |
| 40% floor | `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`; below/above-floor counterfactual in stage 05 | source-verified |
| 50% export / 8¢ | `ENERGY_GRID_EXPORT_SHARE = 0.5`; `POWER_EXPORT_CENTS_PER_KWH = 8`; `powerExportQuoteCents` (stage 06) | source-verified |
| Second call in a year | `ALREADY_SETTLED`, no posting (stage 05) | source-verified |
| Second year | new `energySettlementOnceKey(..., yearIndex)`; `lastSettledYearIndex` excludes the settled year; the day-365 night pass settles again | source-verified |
| Invariants | `invariants.ts:157` calls `assertDiversifiedState`; `tick.ts#runTick` runs it every Night/validated tick | source-verified |
| Invariant bounds | site count ≤ 20, `field.energyUse` matches a site, condition 0..100, `lastSettledWindMultiplier` 0..2 | source-verified |
| Committed tests | `tests/energy-settlement.test.ts` (second year / ALREADY_SETTLED), `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` (season NAV non-destructive) | committed-artifact |

## Fixed-seed 365-day reconciliation

Setup: seed `wind-audit-2026`, `realism_v1` standard, canonical opening
(`F-001` 40 ac, 10,000,000¢ cash), year 0, horizon 365. Convert one acre.

| Line | Cents |
|---|---:|
| Capital | −1,400,000 |
| Decommission liability | −140,000 |
| Metered wind kWh (13,120) at 8¢ = 104,960 | +104,960 |
| Export share (6,560 kWh) | settled via `settle_power_export` at 8¢ |
| Structure resale basis (0.6 × capital) | +840,000 |
| **Ending NAV vs opening** | **−595,040** |

- The 40-acre full conversion would cost 56,000,000¢ > the 10,000,000¢ opening
  cash, so a 365-day agent must stage; the staged one-acre site removes the
  whole field from cropping (EN-WIN-02), so the true opportunity cost is the
  full 40 acres' margin.
- Simple payback at the metered 104,960¢/yr is ~13.3 years; the published
  `energyPaybackYears` with the 160,000¢ advisory is 8.75 years (EN-WIN-05).
- Repeat year 1: the same site is still present; `lastSettledYearIndex` is 0 so
  it is due again at year 1 day 365; the year-1 regime draw drives a new
  multiplier; the second settlement uses a distinct once key; condition and
  meter persist. On a storm-damaged site, the reduced condition persists across
  years and there is no repair (EN-WIN-06).

## Technical support vs economic result

- **Technical support:** the wind loop exists end to end and is bounded,
  deterministic and repeatable; no Critical or High defect. Partial stages:
  staged-conversion field block (02), observation deadline/export prompts (08),
  storm-damage repair (09), and the economic misquote (10).
- **Economic result (this seed, 365 days):** negative. One acre returns
  104,960¢ against a 1,400,000¢ capital cost and a 140,000¢ liability. This is
  not evidence of entity profitability across other seeds or regimes; it is
  one fixed-seed arithmetic counterexample to the published 160,000¢ quote.

## Gaps

- **EN-WIN-05 (Medium)**: published revenue/payback assumes a linear mean wind
  multiplier and no cubic power curve; the metered physics is lower.
- **EN-WIN-02 (Medium)**: the staged acreage captures only the converted acres
  while blocking the entire field.
