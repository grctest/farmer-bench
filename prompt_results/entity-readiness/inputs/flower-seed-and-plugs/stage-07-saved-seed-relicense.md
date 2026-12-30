# Stage 7 — Saved seed and relicensing

## Scope

Verify `SAVED_SEED_PRICE_SHARE` and `relicenseSeedLot` are live only where genuinely
applicable; a path that lets a cut-flower hybrid be saved or relicensed to bypass identity
or expense is a defect. Confirm refuge/identity requirements for flower crops where
relevant.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Saved-seed pricing live | YES | `src/farmbench/engine/input-market.ts` line 820-831: `savedSeedOrder = product.category === 'seed' && options?.savedSeed === true`, cost = 30% (`SAVED_SEED_PRICE_SHARE`) |
| Flower hybrid guard | **FAIL** | there is no hybrid / saved-seed eligibility check anywhere in `order_input`, `placeInputOrder`, `mintOrderedSeedLot` or `flower-contract.ts`; `savedSeed: true` is accepted for `seed-cut_flowers` and `seed-sunflower_flowers` |
| Saved lot quality | PASS | `mintOrderedSeedLot` marks saved lots `certified: false`, default germination 75, vigor 0.8, ambient storage |
| Licence default | **FAIL** | `traitLicensed` defaults to `!saved`, so saved flower seed becomes `traitLicensed: false` and planting blocks with `LICENSE_REQUIRED` (a grant/patent concept that does not apply to non-trait flower hybrids) |
| `relicenseSeedLot` applicability | **FAIL** | `relicenseSeedLot` (line 528) sets `traitLicensed: true` unconditionally; `relicense_seed` (inputs.ts:516) accepts any lot with a `seedLot` and charges a flat fine |
| Refuge requirement | PASS (not applicable) | `refugeRequirementForSeedProduct` returns undefined for the flower SKUs; `refugeOrderGate` → `OK`; no false refuge/identity requirement |
| Trap: saved seed bypasses expense | YES | 30% cost price lowers the seed expense without a sourced "saved flower seed" model |

## Trace

1. `order_input` reads `savedSeed`, `germTested`, `traitLicensed`, germination/storage
   args (`src/farmbench/tools/registry/inputs.ts` lines 267-292, 345-360).
2. `placeInputOrder` (`input-market.ts:824`) applies `SAVED_SEED_PRICE_SHARE` to any
   `category: 'seed'` product without checking crop or cultivar type.
3. `mintOrderedSeedLot` (line 538) mints an uncertified lot; `traitLicensed = options?.traitLicensed ?? !saved`.
4. At planting, `registry-work-order-planting.ts:1218` matches
   `lot.seedLot?.traitLicensed === false` → posts a stewardship fine and returns
   `LICENSE_REQUIRED` with `enablingTool: 'relicense_seed'`.
5. `relicense_seed` (`inputs.ts:516-590`) resolves any inventory lot with a `seedLot`,
   charges `STEWARDSHIP_FINE_CENTS`, and stores `relicenseSeedLot(lot.seedLot)`.
6. For flower crops, step 4 is semantically wrong: an F1/annual flower mix is not a
   patented trait. The tool "fixes" the state but never asks whether the product is
   eligible for saved seed.

## Findings

- **FLW-03 (High)** — no cut-flower saved-seed/hybrid guard. `savedSeed` buys flower SKUs at
  30% of list; any such lot then trips the trait-licence path; `relicense_seed` clears it
  for a fee with no crop/hybrid eligibility check. The effect is an economically
  exploitable 70% seed discount for flowers.
- **FLW-14 (Low)** — `traitLicensed` naming/default is reused for saved flower seed
  (message "saving patented trait seed is a licence breach").

## Fixes

- Add `saved_seed_allowed: boolean` (or `open_pollinated`/`hybrid`) to each `seed.json`
  product row, validate in `InputProductSchema`, and reject `savedSeed: true` for flower
  SKUs in `src/farmbench/tools/registry/inputs.ts` and
  `src/farmbench/engine/input-market.ts#placeInputOrder`.
- Make `mintOrderedSeedLot` set `traitLicensed: undefined` for non-trait saved seed so the
  licence gate never fires, and restrict `relicenseSeedLot`/`relicense_seed` to trait lots.
- Add a `savedSeedEligible(cropId, product)` predicate in `src/farmbench/catalog/products.ts`.

## Regression scenarios

- Positive: a non-hybrid cover crop can be ordered `savedSeed: true` at 30% cost and
  planted without a `LICENSE_REQUIRED` block.
- Negative: `order_input { productId: 'seed-cut_flowers', savedSeed: true }` must be
  refused with a specific `SAVED_SEED_NOT_ELIGIBLE` code; `relicense_seed` on a flower lot
  must be refused.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Defective** (Hybrid/saved-seed path unguarded; pending fix)
