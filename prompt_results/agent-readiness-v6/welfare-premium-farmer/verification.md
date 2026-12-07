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
