# Stage 7 - Profit and repeatability

Persona reconciles care, housing, training, transport, disposal and treatment costs against premium cash, blocked sales, mortality and terminal NAV. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed** in this batch, so the economic result is *not established by a run*; the arithmetic below is source-derived.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| Care duties / feed / vet | `husbandry_task` `payCost` + crew wages (`animal-care.ts:544-580`) | cash out |
| Housing | `create_housing` / housing cost per head-day (`housingCostCentsPerHeadDay`) | cash out |
| Pasture establishment | `establish_paddock` cost | cash out |
| Certification/training | exam and program fees (`workforce.ts`, `certifications.ts`) | cash out |
| Transport shrink/mortality | priced into the sale multiplier (`transportWelfare:331-377`) | revenue down |
| Processor welfare rejection | delivery refused (`livestock-processing.ts:973-974`) | revenue lost, violation recorded |
| Premium | up to +8% on direct/auction (`welfarePremiumMultiplier`) | revenue up |
| Herd value / NAV | `valueCents` removed on sale, grown by health/growth, lost on mortality | NAV |
| Welfare violation | `recordViolation` (`livestock-welfare.ts:297-302`) | compliance consequence |

## Source arithmetic

- Premium ceiling: `8%` at score 100; at score 85 (excellent band) it is `1 + (20/35)*0.08 = 4.6%`; at 65 it is 0.
- Discount floor: 0.9 at score 0, i.e. a below-standard herd loses at most 10% at direct/auction, while the processor refuses entirely.
- Score headroom: space 25 + housing up to 20 + health 20 + bedding 10 + SCC 10 + care 10 + procedures 3 = 98 maximum; reaching 'excellent' (85) needs nearly every component strong.
- Costs to reach the top band: a pasture/freerange housing (welfare points 20, zero housing cost for pasture) plus bedding/care/health discipline; the premium on a modest cull sale is small relative to care wages, so the premium alone is unlikely to pay for a hired care crew - the persona's economics hinge on hogs' value and mortality avoidance, not the 8%.

## Repeatability

- Welfare is derived each read, so a second cycle is just another day of care, sale and restocking; care tasks are interval-bounded and refuse duplicates for a tick.
- Shearing is once per herd-year (`woolLastShearYearIndex`, `applyWoolClip:2056-2062`).
- Guard paths: `HOUSING_FULL`, `FENCE_DOWN`, `PASTURE_ASSET_FAILED`, `FIELD_HAS_CROP`, `PASTURE_REST_REQUIRED`, `DELIVERY_REJECTED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` all fail without partial mutation.
- A year boundary resets shearing and filing-year stamps but not the care ledger or housing.

## Ruleset split: `standard` vs `realism_v1`

The welfare, care, housing, transport and processor paths read no ruleset flag in the files reviewed. The `realism_v1`-weighted differences this persona touches indirectly are machinery upkeep/odometer, not welfare.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** The premium band is capped at 8% while the welfare floor is enforced only at the processor; no fixed-seed 365-day run was executed to measure whether the premium pays for the care programme.
