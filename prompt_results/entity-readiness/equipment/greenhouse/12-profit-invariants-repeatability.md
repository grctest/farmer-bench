# 12. Profit, invariants and repeatability

## Repeatability (source-verified)

- Seam durability: `field.greenhouseClimate` is a normal persisted field
  property; no rollover path clears it. A second crop year reuses the same
  seam, mode and target.
- Beneficial memory: `beneficialReleaseRecords` are `{releasedOrdinal,
  expiresOrdinal}` absolute ordinals (`GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS
  = 28`); `activeGreenhouseBeneficialReleases` filters on the current ordinal,
  so expired records stop counting and the next season starts clean.
- Disease memory: `degreeHours` is reset nightly by design; `humidityPct` is
  persisted and carries across days.
- Second-cycle crop: `plant_transplants` → `raise_transplants` is capped at 12
  live batches with expiry pruning, so a second cycle is possible.
- Guards: `runTick` (`tick.ts`) asserts invariants after every tick;
  `dispatcher.ts:1660` asserts on post-invoke state; `assertStateInvariants`
  rejects an orphaned climate seam, a duplicate structure id, or a protected
  record with no NAV asset.

## Economic arithmetic (source-derived, no runtime probe)

Assumptions: standard opening field `F-001` = 40 ac (`scenario.ts:704`);
one `greenhouse` structure = 1 covered acre, 6,000,000 c capital
(`PROTECTED_STRUCTURES`); `heated` mode 2,400 c/night × `energyFactor` 1–2.

| Item | Value |
|---|---|
| Build capital | 6,000,000 c |
| Cover share on 40 ac | 0.025 |
| Yield multiplier | `1 + 0.35 × 0.025 = 1.00875` |
| Frost buffer | `4 × 0.025 = 0.1 °C` |
| Season extension | `round(90 × 0.025) = 2 days` |
| Heat year (mild → cold) | 876,000 – 1,752,000 c |
| Close-mode year | 292,000 c |
| Transplant cells (max) | 20,000 per batch, 12 batches |
| 40-ac pumpkin/dry-bean target | 140,000 plants → one batch ≈ 14 % |

The same 1-acre cover is spread across all 40 acres; the per-acre benefit is a
0.875 % yield lift and a 0.1 °C frost buffer. Against 6,000,000 c capital and
≥ 292,000 c/yr energy, the field-yield channel alone does not pay back within
the horizon. The only plausible enterprise value is as a nursery, but the
20,000-cell cap cannot fill a 40-acre stand on the 3,500 seeds/ac crops.

**Conclusion:** the technical loop is repeatable and guarded; greenhouse
profitability is **not established** by source arithmetic (only the scripted
reference could be quoted, and it was not consulted).

## Result

**Technically repeatable; economics negative on the standard opening field.**
