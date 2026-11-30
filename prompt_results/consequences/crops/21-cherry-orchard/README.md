# Consequence audit — Cherry orchard block (`cherry`)

Source-only audit of neglected, delayed, mistimed, overloaded, frost-exposed, unharvested, and removed care for one `cherry` perennial block. Profile facts: Cherry orchard, 1000 chill hours, dormancy days 355 to 65 (wrap), thinning days 105 to 165, bearing at 5 years, `biennialStrength` 0.1, `targetCropLoadPct` 68, establishment 2,000,000 cents per acre, prune 26,000, thin 28,000, yield 10,000 lb per acre at 90 cents per lb.
`cherry` lives in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` and is absent from `src/farmbench/catalog/schemas.ts#CROP_IDS`. The block id is an engine block on a field, the structure id is `PERENNIAL-<fieldId>`, and the fruit lot id is `FRUIT-<fieldId>-<year>`. No annual plant path exists for it.

## Overall verdict

**Partially functional.**

## Technical-support result

Live: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#isPerennialCropId`, `#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`, `#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`, `#perennialBlockFactor`, `#perennialQualityFactorForField`, `#recordBlockYield`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`, `#lienSaleGuard`, `#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`. Gaps: no `cherry` entry in `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` and no injury state in the block module; no disease state and no `cherry` key in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`; fruit lots carry no cooler or decay seam and settlement is at book value; only lien and invalid-sale guards exist with no disposal path.

## Economic result

Not verifiable source-only. Establishment of 2,000,000 cents per acre plus annual prune and thin costs post real ledger lines, and the bearing gate (`NOT_BEARING` until age 5) means no cherry sale exists inside a 365-day or a 730-day run by design; `get_perennial_status` must report `paybackBeyondHorizon` and `noMonetizationPath` rather than a fake harvest. Realizable value is about 900,000 cents per acre against establishment of 2,000,000, so multi-year payback, salvage at resale basis, and liened-lot outcomes cannot be proven profitable without an authorized multi-year runtime probe.

## Run identity

Seed 1, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days. Repeat seeds 2 and 3 use the same identity. Multi-year bearing, biennial, and removal claims use 730 days. Realism `realism_v1` applies where weather seams matter. No runtime probe was authorized; no tests, lint, typecheck, `lat check`, full check chains, or providers were run.

## Evidence classes

Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. A helper, constant, notice, or schema without a live caller is not an implemented consequence. All gate verdicts below are source-verified unless a row explicitly records a MISSING seam.

## Gate verdicts

| Gate | File | Verdict |
|---|---|---|
| Gate 01 | [Triggerable and reachable](./gate-01-triggerable-and-reachable.md) | Partially functional |
| Gate 02 | [Immediate and stateful](./gate-02-immediate-and-stateful.md) | Partially functional |
| Gate 03 | [Progressive and bounded](./gate-03-progressive-and-bounded.md) | Partially functional |
| Gate 04 | [Propagating](./gate-04-propagating.md) | Not functional |
| Gate 05 | [Persistent](./gate-05-persistent.md) | Partially functional |
| Gate 06 | [Observable and actionable](./gate-06-observable-and-actionable.md) | Partially functional |
| Gate 07 | [Recoverable at real cost](./gate-07-recoverable-at-real-cost.md) | Partially functional |
| Gate 08 | [Valued and refused correctly](./gate-08-valued-and-refused-correctly.md) | Not functional |
| Gate 09 | [Settled and durable](./gate-09-settled-and-durable.md) | Partially functional |
| Gate 10 | [Repeatable and economical](./gate-10-repeatable-and-economical.md) | Partially functional |

## Links

- [Causal chain matrix](./causal-chain-matrix.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

## Coverage caveats

`cherry` is a perennial profile, not a catalog crop id; dynamic block, structure, and lot ids come from persisted state and are never invented. Frost, disease, cold-chain, disposal, and buyer-refusal mechanics are reported as gaps with exact file and symbol fixes rather than invented damage. The five-year bearing gate is the longest of the orchard profiles, so every monetisation claim inside the scored horizons is a defect by construction.
