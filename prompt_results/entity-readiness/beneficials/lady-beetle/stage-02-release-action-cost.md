# Stage 2 - Release action and cost

**Verdict: Partial** (source-verified). The action is exposed, priced per acre, capped and non-destructive on rejection; the input-lot lifecycle is the defect.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| One exposed action; schema admits `fieldId`, `beneficialId`, `lotId` and aliases | `src/farmbench/tools/registry/field-work.ts` lines 1721-1799; `src/farmbench/tools/input-schema-fallbacks.json` `release_beneficials` key list | source-verified |
| Empty call fails at the boundary with named alternatives | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` lines 563-566; `#withRequiredArgs` lines 738-... | source-verified |
| Charges `max(1, round(acres × 1,800))` | `beneficials.ts#releaseBeneficials` lines 168-171 | source-verified |
| 40-acre standard field -> 72,000¢ per release | arithmetic on `scenario.ts` `acres: 40` and 1,800¢/acre | source-verified |
| Six-release cap over active records | `beneficials.ts` lines 148-154; `MAX_BENEFICIAL_RELEASES_PER_FIELD` | source-verified |
| Same-day duplicate rejected before the engine call | `field-work.ts` lines 1745-1759 via `beneficials.ts#beneficialReleasedToday` | source-verified |
| Rejections post no cash or inventory | every `return { ok:false }` in `releaseBeneficials` precedes `postLedgerEntry`; the tool returns the original `state` | source-verified |
| Matching input lot is decremented | `beneficials.ts` lines 155-167, 198; `#consumeBeneficialLot` lines 219-229 | source-verified |
| Consumed lot keeps `valueCents` at quantity 0 | `#consumeBeneficialLot` only rewrites `quantity`; `src/farmbench/engine/scoring.ts#computeNav` sums `lot.valueCents` over all inventory (lines 771-773) | source-verified |
| A zero-quantity lot blocks later releases | `beneficials.ts` lines 155-167: the first lot matching the product is selected whenever `lotId` is absent, and `lot.quantity < 1` returns `INSUFFICIENT_INVENTORY` | source-verified |

## Trace

- **Tool/schema:** `release_beneficials`, `field_work`, order 24.6, phase `M/A/E`, generated schema over `fallbackArgKeysFor` + required alternatives. `dry_run` is admissible because `field_work` is in `DRY_RUN_DOMAINS` (`src/farmbench/tools/dry-run.ts`).
- **Registration/availability predicate:** single registration; no state predicate; always advertised in the three interactive phases.
- **Handler:** `field-work.ts#release_beneficials` -> `beneficials.ts#releaseBeneficials`.
- **Engine mutation:** `field.beneficials = [...active, release]` (line 200), `inventory` (line 198), `ledger` + `finance.cashCents` (lines 185-215).
- **Scheduler/Night caller:** none - the release is immediate; no work order is created. (Not a gap for a paid field record, but recorded explicitly.)
- **Persisted state/invariants:** `BeneficialRelease`; cap on active records; unique ids; `untilDay <= 365` and `untilDay >= releasedDay` (`invariants-extra.ts` lines 504-513). The zero-quantity beneficial lot passes the lot invariant (only negative quantity is rejected, lines 2319-2325).
- **Observation:** `beneficialReleases` in scouting and field observation; expiry alert.
- **Ledger/NAV settlement:** `crop_protection` debit / `cash` credit; inventory value unchanged on consumption, so NAV keeps the consumed lot's value.
- **Exact source symbol:** `releaseBeneficials`, `consumeBeneficialLot`, `beneficialInputProductId`, `beneficial:lady_beetle` catalog row (`src/farmbench/catalog/data/products/bee_supply.json` lines 66-79, 1,800¢ per `each`).
- **Evidence class:** source-verified.

## Findings

- **BEN-H1 (High):** after a lot-backed release, the lot stays in inventory at quantity 0 with its full value. Consequence 1: every later release without an explicit `lotId` fails `INSUFFICIENT_INVENTORY` because the stale lot is the first match. Consequence 2: `computeNav` counts the phantom value until some unrelated storage pass happens to drop zero lots.
- **BEN-L1 (Low):** the cash band is per acre while the lot is priced per `each`; consuming the lot adds 1,800¢ of cost instead of substituting for part of the band.
- **BEN-L3 (Low):** `untilDay` is clamped to 365, so a late-season release gets a shorter window than the advertised 30 days.

## What would prove it at runtime (not run)

A fixed-seed probe on seed `'1'`, `realism_v1`, standard opening: `order_input beneficial:lady_beetle quantity=1`, `release_beneficials F-001 lady_beetle`, then a second `release_beneficials` with no `lotId`; assert the second succeeds, the zero lot is gone, and `computeNav` is unchanged by the consumption. Not authorized here.
