# Consequence audit - fish pond

Fresh audit of the bounded, non-catalog aquaculture enterprise implemented in
`src/farmbench/engine/animal-enterprises.ts` (inventory product `fish`, work-order
`cropId: 'fish'`). `fish` is **not** an `ANIMAL_ID`: there is no fish species row,
no animal herd, and no fish entry in `CULL_PRODUCT_BY_SPECIES`. Pond ids are
generated (`POND-<yearIndex>-<n>`) and fish lot ids are
`FISH-<pondId>-<year>-<day>`, so none are invented here. Prior audits in this
folder were read only as historical leads and are re-adjudicated.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm; ponds are built on owned fields |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for pond carry-over |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - `lat.md/` and catalog JSON.
- **runtime-probed** - none.
- **historical** - prior audit text only.

## Overall verdict

**Partially functional.** Technical support: build, stock, care, aerate, treat,
repair, harvest (behind an active work order), sell (behind the fish lien guard),
the dissolved-oxygen alert and the disease-pressure alert are all implemented and
wired. Economic result: the fish price is a registered provisional estimate, the
harvest mints inventory without relieving the stocking basis, and grade-C lots
have no lawful outlet, so a bad cycle can strand capital. Two structural seams
remain cosmetic: pond condition does not affect production, and the status readout
reports water demand as delivered.

Severity counts: Critical 0 - High 0 - Medium 5 - Low 6.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- `fish` is an enterprise/product id; no catalog animal, grade vocabulary or
  species husbandry applies. The fish grade table `FISH_GRADE_MULTIPLIER`
  (A 1.1, B 1.0, C 0.85) is distinct from the general `GRADE_MULTIPLIERS`.
- No fish processing, donation or disposal outlet exists; donation fails lot
  traceability for fish lots (no origin fields).
- The mass-mortality marker is persisted but has no sale/delivery consumer.
- Runtime pond outcomes over 365/730 days are source-derived only.
