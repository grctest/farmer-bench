# Stage 5 — Calibration

The persona needs a calibrated baseline the coupling builds on and evidence that the pass-through band is checked. The base is now catalog-sourced with explicit provenance (a real improvement over v1), but the calibrated FSA reference still lives in a separate program-payment path and no calibration band covers beta pass-through.

## What works

- Opening market bases come from the crop catalog with `sourceId: 'catalog:<crop>#provenance.economics'` and the catalog confidence (`src/farmbench/engine/scenario.ts:376-398`) and are passed into `createMarketState` (`:494`). `createMarketState` also exposes `marketPriceProvenance` (`src/farmbench/engine/markets.ts:326-334`), so the base is auditable rather than a bare literal. [[lat.md/catalog-domains#Registers and realism data]]
- `FSA_CALIBRATED_REFERENCE_CENTS` is a real calibrated table (`src/farmbench/engine/calibrated-finance.ts:230`), now consumed by ARC/PLC payment logic (`src/farmbench/engine/fsa.ts:77-78`) and program quote/read paths (`src/farmbench/engine/programs.ts:118`, `src/farmbench/tools/registry/programs.ts:141`).
- Price-forecast calibration replays the same `stepMarketPrices` close series (`src/farmbench/engine/marketing-plan.ts:51-119`), so there is a deterministic market history a macro band could reuse. [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- `input-market.ts` does not import `calibrated-finance.ts`; the coupling denominator is the *market profile* base, not the calibrated FSA reference. The two baselines can disagree, and the agent gets no warning that the pass-through is measured against a different anchor than the published FSA price.
- `CALIBRATION_BANDS` / `B2_CALIBRATION_DOMAINS` (`src/farmbench/validity/calibration.ts:227-240,309-732`) contain no macro-coupling or input-beta domain. The betas are explicitly provisional (`input-market.ts:36-42`), but no gate checks whether a published move produces a bounded pass-through.
- The read tool does not echo the base source id or confidence, so a provider cannot weight the quote by catalog confidence.

## How to fix

Either drive the coupling denominator from a sourced calibrated reference or surface `baseSource`/`baseCents`/`confidence` and label the quote provisional; add a `macro_coupling` domain to `CALIBRATION_BANDS` asserting bounded pass-through for each `price_index` on fixed seeds, and register the betas through `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` ([[lat.md/catalog-domains#Schema and validation]]).

## Evidence

- `src/farmbench/engine/scenario.ts:376-398,494`; `src/farmbench/engine/markets.ts:326-334`; `src/farmbench/engine/calibrated-finance.ts:230`; `src/farmbench/engine/fsa.ts:77-78`; `src/farmbench/engine/programs.ts:118`.
- `src/farmbench/engine/input-market.ts:36-51` (provisional notice) and absence of any calibrated-finance import in that file (verified by direct read of `:1-35`).
- `src/farmbench/validity/calibration.ts:309-732` band list (no macro entry).
