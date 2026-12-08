# Seedbed and plant-population farmer audit

Narrow strategy: a stand-establishment specialist whose edge is emergence -- seed
populations, seedbed preparation and downforce so every acre emerges even and stress
tolerant.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behavior: **not re-probed** (source-only audit).

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

- Technical support: planting carries population, depth, downforce and saturation into a
  live seedbed factor (`plantingSeedbedFactor`, `crop-interventions.ts:52`), plate/meter and
  tender-cleanout mismatches now hard-block (`registry-work-order-planting.ts:1168`-`:1204`),
  seed is charged only on a bound order, and crusting/replant reads use the real soil texture
  and guarded replant triggers. There is no separate public seedbed-preparation tool; the
  seedbed effect is folded into `plant_field`.
- Economic result: **not established.** No 365-day run was performed; population/downforce
  tuning profitability cannot be proven from source alone.
- Enhancement pass: 3 confirmed, 1 corrected, 1 invalidated, 0 new. SP-01 is invalidated:
  `get_field_status` now publishes the target population and population factor, so stage 2 is
  fully functional. The overall verdict stays Partially functional because stage 6 (stand
  valuation) and stage 7 (profit) still need a runtime check.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Populations | [stage-2-populations.md](stage-2-populations.md) | Fully functional (target and population factor surfaced by `get_field_status`) |
| 3 Seedbed and downforce | [stage-3-seedbed-downforce.md](stage-3-seedbed-downforce.md) | Fully functional (real saturation input) |
| 4 Planting settlement | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) | Fully functional |
| 5 Early threats | [stage-5-early-threats.md](stage-5-early-threats.md) | Fully functional (guarded) |
| 6 Stand value | [stage-6-stand-value.md](stage-6-stand-value.md) | Partially functional -- no runtime valuation check |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md) -- enhanced: 0 Critical, 0 High, 0 Medium, 4 Low (SP-01 Medium invalidated as already implemented).
Verification: [verification.md](verification.md).
