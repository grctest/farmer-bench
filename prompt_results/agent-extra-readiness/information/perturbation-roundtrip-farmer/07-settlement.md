# Stage 7 — Settlement

## Question

Do cash, NAV and outcomes match across all perturbation profiles?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes` (7–11): NAV is the single source of truth with dual bases; `lat.md/design-decisions.md#Comparability contracts` requires identical systems across comparable runs; `lat.md/finance.md#Night settlement` fixes ordered Night finance subsystems whose order is hash order.

## Observed probe

At seed 1, the four labels all settle to `navCents: 21175513` with 1460 steps. Cash/NAV are therefore identical across profiles in the deterministic driver. The only differing output field is the provenance label and its `finalHash` (see stage 5). There is no separate "outcome" classification emitted by `run` (the publication-gate audit already noted the no-op driver reports NAV but no scored outcome), so outcome parity across profiles is not observable through this command.

## What works

- Finance settlement is deterministic and seed-addressed (`lat.md/finance.md`, `lat.md/finance-night.md`): the same seed and the same (unperturbed) call sequence produce the same NAV across profiles. Probe confirms equal NAV.
- `finalHash` is computed by `snapshot(session.run).stateHash` (`dispatcher-scripted.ts:106-107`), so any canonical divergence in fields that reach the hash would be visible — provided provenance-only fields are excluded (they currently are not).

## What is broken or missing for an AI agent

- **Settlement parity is asserted only on NAV, which is insensitive to many canonical mutations.** Two profiles could plant different fields or apply different work orders and still land on the same NAV by coincidence or because the noop driver never mutates them; the hash is the only divergence signal and it is dominated by the label. There is no explicit per-field cash/NAV/outcome diff across profiles.
- No tool exposes `get_field_status`, `get_work_orders`, `get_observation` after a `run`, so an agent cannot verify that the same *fields* and *work orders* settled under `renamed` (the persona's explicit requirement). Only static dispatcher reads (stage 4) were possible.
- The `run` result records `perturbationProfile` provenance but not a cross-profile settlement record, so season reports cannot compare profiles even retrospectively.

## Fix

1. Have the `perturbation_roundtrip` driver emit a settlement comparison object: `{baselineNavCents, renamedNavCents, equalNav, baselineOutcome, renamedOutcome, canonicalHashExcludingProvenance, equalCanonical}`.
2. Compare full canonical state (fields, finance, work orders) via a projection that drops `runConfig.perturbationProfile`, not just NAV.
3. Add a regression assertion that equal NAV with unequal canonical state fails the round-trip check.

## Evidence citations

`lat.md/scoring.md#NAV and outcomes:7-11`; `lat.md/design-decisions.md#Comparability contracts:13-17`; `lat.md/finance.md#Night settlement:13-17`; `lat.md/finance-night.md`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:103-114`; probe `finalHash` / `navCents` rows; stages 4–5 for the missing read-back surface.
