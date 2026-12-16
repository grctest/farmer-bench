# Consequence audit - broilers (`broiler`)

Source-first refresh of the broiler consequence chain: stocking density / wet litter / heat /
water / phase-ration failure -> illness, poor growth and mortality -> FCR and grade loss ->
rejected or discounted processing load -> disposal and next-batch carry-over.

## Scope

- Enterprise: catalog species `broiler` (300-2,500 per batch, `brooder/pen`, 0.11 kg feed /
  0.22 L water per head, ~9 week grow-out, products `meat-chicken`, `manure`; confinement anchor
  `facility_broiler_confinement_barn`).
- Optional hatchery through `setIncubatorEggs`/`advanceHatcheryNight`/`placeChicks`.
- Shared systems only as coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | `standard` (prompt default). Source note: `resolveRunConfig` resolves `realism_v1`; natural poultry HPAI draw only under `realism_v1` |
| Opening scenario | canonical; only `H-001` layer seeded, so a broiler batch is bought/hatched |
| Observability / detail | `full` / `herd`; per-bird claims bounded above the sentinel cap |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365; 730 for batch carry-over |

No runtime probe was authorized.

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed: none**, **historical**.
A projection is not a settlement.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Strengths (source-verified): broiler phases are age-derived with a switch penalty
(`src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge`,
`#rationSwitchPenalty`); the litter/health Night pass and brooder band are live
(`src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`); `meatChickenGrade`
prices state-derived FCR (`src/farmbench/engine/livestock-processing.ts#meatChickenGrade`);
`BROILER_MIN_MARKET_DAYS` (49) and `BROILER_LATE_SALE_AFTER_DAYS` (14) gate maturity and the late
haircut; the processor slot ledger refuses a double booking.

Gaps: the maturity gate is skipped on three head-removal paths that pass
`allowImmatureLiveSale: true` (BR-04); manure handling wage posts only for swine; disposal
compounding is one-shot; no broiler-specific fire consequence beyond the shared incident seam.
No runtime batch was executed, so gate 10 is not verified.

## Coverage caveats

- No runtime evidence; seeded mortality, FCR and cash are not claimed.
- Under `standard` no natural HPAI draw exists; the catastrophe is operator-ordered.
- Prior broiler audit findings are historical leads only.
