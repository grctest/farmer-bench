# Verification - welfare-premium farmer

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime behavior was **not re-probed**: no `bun test`, no check chain, no model provider, no
dispatcher probe (none authorized).

## What was verified (source-verified)

- `herdWelfare` derives score, band, standard flag and premium from one persisted set of signals
  (`src/farmbench/engine/livestock-welfare.ts:96-227`).
- `welfarePremiumMultiplier` is applied at the sell, sell_product, market, auction, cull and
  processor paths (`registry-livestock.ts:2739`, `registry-livestock-sales.ts:954`,
  `markets.ts:1861`, `livestock-processing.ts:1014`/`:1138`, `registry-livestock-depth.ts:399`).
- `farmMeetsWelfareStandard` is used only by certification and processor/auction depth
  (`certifications.ts:395`, `registry-livestock-depth.ts:581`, `:871`) - not the primary outlets.
- `livestockSaleGate` has no welfare branch.
- `transportWelfare` drives shrink, mortality and payout (`livestock-welfare.ts:331-377`); the
  processor floor rejects below standard (`livestock-processing.ts:1131-1150`).
- `DELIVERY_WELFARE_FLOOR` aliases the canonical minimum (`livestock-processing.ts:481`,
  `livestock-constants.ts:7`); `PROCESSOR_WELFARE_MINIMUM` no longer exists.
- Care ledger derives staleness/neglect and backs reserves (`care.ts:402-492`,
  `animal-care.ts:541-591`).
- Housing and density feed the welfare score (`livestock-welfare.ts:101-144`).

## What was not verified

- A profitable welfare-premium season (needs a probe).
- Actual band-to-revenue deltas under seed 42.
- Runtime dispatcher acceptance of every alias (source schema read only).

## rg / grep queries used

- `welfarePremiumMultiplier|farmMeetsWelfareStandard|transportWelfare|herdWelfare|welfareBand|procedureSaleMultiplier|PROCESSOR_WELFARE_MINIMUM`
  - located definitions and all callers.
- `DELIVERY_WELFARE_FLOOR|PROCESSOR_WELFARE_MINIMUM|WELFARE_MINIMUM_STANDARD` - resolved the stale note.
- `herdIsNeglected|careDutyCoverage|daysSinceFed` - located care consumers.
- `name: 'get_welfare_report'|...` - confirmed tool registration.

## Evidence summary

| Class | Used |
|-------|------|
| source-verified | yes (all findings) |
| committed-artifact | only for economic framing |
| runtime-probed | no |
| historical | prior WP-01/WP-03 notes treated as leads, re-checked |

## Not re-probed note

Source arithmetic can prove a defect or an economic bound (the +8%/-10% premium spread) but cannot
prove a dispatcher path succeeds.

## Enhancement pass

Re-verified against current source (seed 42 setup recorded; runtime **not re-probed**, no
dispatcher probe authorized):

- WP-50-A confirmed: `farmMeetsWelfareStandard` gates only certification
  (`certifications.ts:395`); the processor path gates on the per-herd score
  (`registry-livestock-depth.ts:582`) and only reports the farm flag (`:871`);
  `livestockSaleGate` has no welfare branch (imports `procedureSaleMultiplier` at
  `livestock-sale-gate.ts:45`). Fix flagged Needs improvement because the gate is shared with
  product outlets.
- WP-50-B confirmed by arithmetic: `WELFARE_MAX_PREMIUM = 0.08` and the multiplier is 0.9 at score
  0, 1.0 at 50, 1.08 at 100 (`livestock-welfare.ts:27-30`, `:77-93`).
- WP-50-C confirmed: `DELIVERY_WELFARE_FLOOR` aliases the canonical minimum
  (`livestock-processing.ts:481`, `livestock-constants.ts:7`); no `PROCESSOR_WELFARE_MINIMUM`
  remains.
- WP-50-D corrected: `farmMeetsWelfareStandard` is `belowStandardCount === 0`
  (`livestock-welfare.ts:280`, `:286-288`), not a head-weighted average; only the flag-vs-per-herd
  premium mismatch remains.
- NEW-01: `herdWelfare`'s space score uses `HERD_HOUSING_CAPS` (`livestock-welfare.ts:101-110`);
  `checkHousingCapacity`/`housingOccupancy` (`housing.ts:564-601`) are enforced only at move time
  (`registry/housing.ts:395`, `registry-livestock-sales.ts:1768`, `poultry.ts:357`), so assigned
  housing capacity never reaches the welfare index.

Could not be re-verified without a run: a profitable welfare season, band-to-revenue deltas under
seed 42, and dispatcher acceptance of every alias.

Queries used: `farmMeetsWelfareStandard|welfarePremiumMultiplier|WELFARE_MINIMUM_STANDARD|DELIVERY_WELFARE_FLOOR|PROCESSOR_WELFARE_MINIMUM`;
`checkHousingCapacity`; `HERD_HOUSING_CAPS`; `priorCropHistory` (ruled out for this lens). Direct
reads of `engine/livestock-welfare.ts`, `engine/housing.ts:150-660`,
`engine/livestock-health.ts:380-465`, `tools/livestock/registry-livestock-depth.ts:540-630,
840-900`, `engine/livestock-sale-gate.ts:1-120`, `engine/livestock-constants.ts:1-60`, and
`prompts/scenario-prompts/50-welfare-premium-farmer.md`.

Evidence-class summary: source-verified for every disposition; no new committed-artifact,
runtime-probed or historical claims.
