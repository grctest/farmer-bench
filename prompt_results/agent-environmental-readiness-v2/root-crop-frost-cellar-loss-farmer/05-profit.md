# Stage 5 — Profit

## Question

Does the regraded lot settle at the lower grade through every outlet, with a fixed-seed counterfactual showing the protected lot earns more?

## What the code does

- `src/farmbench/engine/market-sale-paths.ts:201` — `rootStorageSettlementDock` returns
  `max(storageLossPct, clampConditionDock + cellarRotPct)` (clamped 0..0.6) and
  `settledLotPriceCents` (`market-sale-paths.ts:645`) applies it as
  `min(price, gradeAdjustedMarketPriceCents * (1 - dock))`.
- `src/farmbench/engine/market-sale-paths.ts:31` — `NO_CONTRACT_CODE = 'NO_CONTRACT'`;
  `noContractRefusal` returns it for strict contract crops. `src/farmbench/engine/timing-curves.ts:1069`
  lists `potato` and `pumpkin` in `CONTRACT_SALE_STRICT_CROPS`, so a potato lot with no open buyer contract
  is refused by `sell_spot`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:675-687` returns
  `code: settledPricing.refusal.code` — i.e. it returns the **unregistered** string `NO_CONTRACT` to the
  dispatcher.
- Grade discounts: `src/farmbench/engine/grade-discounts.ts` (`US No. 1: 0`, `US No. 2: 0.02`,
  `US No. 3: 0.05`, `sample: 0.15`).
- `sell_spot` is the only outlet for root weight lots (`isRootWeightLot` →
  `rootAwareSaleRedirect = ['sell_spot']` in `application-constraints.ts:1970`); the elevator/coop paths are
  bushel-only.

## Runtime probe (seed 1, same day 276 night, same starting lot)

Both worlds: 1,000 cwt potato, `US No. 1`, value 1,200,000 c.

| step | exposed (no protect) | protected (`protect_clamp`, 1,200 c) |
|---|---|---|
| after frost night | 966 cwt, `storageLossPct` 0.034, `US No. 1` | 1,000 cwt, `storageLossPct` 0, `US No. 1` |
| `sell_spot` without contract | `HARNESS_ERROR`: "tool sell_spot returned unregistered result code NO_CONTRACT" | (same path) |
| after `sign_marketing_contract` (`food_hub` forward, 2,000 cwt @ 1,133 c) | `OK` | `OK` |
| `priceCentsPerUnit` (quote) | 1,197 | 1,197 |
| `effectivePriceCentsPerUnit` | **1,156** (`1197 × 0.966`) | **1,197** |
| `grossRevenueCents` | 1,116,696 | 1,197,000 |
| `netRevenueCents` | 1,113,905 | 1,194,007 |
| `cash` after night + protection + sale | 9,442,742 | 9,521,644 |
| **cash delta (protected − exposed)** | — | **+78,902 c** (net of the 1,200 c protect cost) |

The `grade` reported on both sales is `US No. 1` because one 3.4% night is below the 0.10 regrade threshold
(see the 5-night ladder in [03-night-writer.md](03-night-writer.md)); the regrade path itself is real.

## Verdict

**Partial.**

- The counterfactual is strongly positive: protecting the clamp avoids a 3.4% physical shrink and keeps the
  full 1,197 c/cwt quote, worth ~+80,100 c before the 1,200 c cost.
- The regraded lot does settle through the shared settlement helper (`settledLotPriceCents`) used by the
  only root outlet, so every outlet that can sell root weight settles the same lot state.
- Two blockers:

  1. **Unregistered `NO_CONTRACT` code → harness error.** A potato lot without an open buyer contract is a
     legitimate refusal, but returning an unregistered code makes the dispatcher surface
     `HARNESS_ERROR` (`harness: true`) with no `enablingTool`; the agent is told a programming fault
     occurred instead of "sign a forward contract". The `enablingTool: 'sign_forward_contract'` hint built
     in `market-sale-paths.ts:110-120` is lost.
  2. **Double dock.** The frost loss is charged twice against the same `storageLossPct`:
     `applyRootFrostExposure` shrinks `quantity` by 3.4% (and `valueCents` proportionally, so per-unit value
     is unchanged), and then `rootStorageSettlementDock` docks the unit price by the same 3.4% again
     (`effectivePrice 1156` vs `1197`). The exposed lot nets 6.7% less revenue than the protected lot for a
     3.4% physical loss.

## Fix

- Register `NO_CONTRACT` in the tool-result code set (`src/farmbench/tools/registry-types.ts` /
  `src/farmbench/core/errors.ts` taxonomy and `src/farmbench/tools/tool-codes.ts`), or have
  `sell_spot` map the refusal to an existing registered code (e.g. `CONTRACT_REQUIRED` / `PRECONDITION_FAILED`)
  while carrying `enablingTool: 'sign_forward_contract'` in `data`.
  A regression test should drive `invokeTool(session, 'sell_spot', …)` for an uncontracted potato lot and
  assert `ok === false` with a registered code and no `harnessErrors` entry.
- Fix the double dock: in `src/farmbench/engine/market-sale-paths.ts:201-223`, `rootStorageSettlementDock`
  must not apply the share already charged by a Night shrink. Either subtract the already-settled
  loss from `valueCents/quantity` (the lot value already carries it) or track a `settledLossPct` on the lot
  and dock only the difference (`storageLossPct - settledLossPct`), matching the stated intent of the
  comment at `market-sale-paths.ts:851-853` ("the cap never stacks on top of an already value-reduced lot").
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`: on refusal, ensure `data` includes the
  `enablingTool` from `settledPricing.refusal` (it currently drops it).

