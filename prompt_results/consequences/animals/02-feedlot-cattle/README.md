# Consequence audit - feedlot cattle (`feedlot`)

Source-first refresh of the feedlot consequence chain: ration/water/thermal failure ->
pen condition and BRD spread -> treatment/withdrawal -> condemned or downgraded carcass ->
processor queue and refusal -> settlement and next-batch carry-over.

## Scope

- Enterprise: catalog species `feedlot` (alias `beef_feedlot`; the catalog and buy tool use
  `feedlot`) - 0-60 head, `pen` housing, 10 kg feed / 40 L water per head per day,
  products `graded-carcass`, `manure`; confinement anchor
  `facility_beef_confinement_barn`, open lot `facility_beef_open_lot`.
- Shared systems only as coupling paths: ration, reserves, pen condition, manure, disease,
  sale gate, processor slots, ledger, NAV.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `realism_v1`; `#resolveLivestockDetail` resolves `individual` |
| Opening scenario | canonical opening; only layer `H-001` is seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`), so the feedlot herd is bought with `buy_livestock` and its `herd.id` read from state |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (4-6 month feeding cycle fits once); 730 for carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified** (code read), **committed-artifact** (catalog/lat.md/CHANGELOG),
**runtime-probed**: none, **historical** (prior audit). Advisory projections
(`survivorsAfterDays`, growth projections) are never credited as settlement.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): the feedlot is the only species with a live pen-cleaning care
reason (`src/farmbench/engine/care.ts#penCleaningDueDays`); the processor slot ledger refuses a
double-booked load (`src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`,
`#processorSlotLedgerKey`); the beef carcass grade is weight/health/ration-derived
(`#beefCarcassGradeForHerd`) with a bounded late-sale haircut
(`#applyLateSaleDiscountCents`); feedlot is correctly non-breedable
(`src/farmbench/engine/livestock-breeding.ts#FEEDLOT_NOT_BREEDABLE`).

Gaps: the per-head manure handling wage is posted for swine only
(`src/farmbench/engine/livestock-tick.ts`); disposal compounding is one-shot per death
movement (`src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`); the
`enableDisposalCompounding` design flag is never read; there is no feedlot-specific animal fire
consequence beyond the shared herd-incident seam. No runtime batch was run, so gate 10 is not
verified.

## Coverage caveats

- No runtime evidence; all behavioural claims are caller-chain derivations.
- Prior feedlot audit findings are treated as historical leads only.
