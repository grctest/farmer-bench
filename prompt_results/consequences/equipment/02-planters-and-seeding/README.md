# Consequence audit — planters and seeding

Fresh source-first audit of `planter_8row`, `planter_16row` and
`potato_planter_4row`, plus shared tractor/seed/field coupling.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` in `resolveRunConfig` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]; 40 leased acres, `F-001` |
| Observability / detail | `full` / `herd` (source default detail `individual`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary claims |
| Runtime | **not re-probed**: no dispatcher probe authorized, no tests/lint/typecheck/`lat check`/providers (batch RULES) |

## Evidence classes

**source-verified** (current `src/farmbench/**`), **committed-artifact** (catalog
JSON / `lat.md`), **runtime-probed** (none), **historical** (prior reports only,
never proof).

## Overall verdict

**Partially functional.**

- **Technical support:** the planting order, seed-inventory gate, queued-to-active
  seed settlement, stand creation, population/depth/down-force penalties,
  planter-calibration seed error, compaction, wear/breakdown/repair and crop
  valuation are wired. Two advertised seams are dead end-to-end: seed-lot
  contamination (no producer, no outlet consumer) and planter implement cleaning
  (tool unregistered, fouling helpers uncalled).
- **Economic result:** planting economics are bounded and priced, but an active
  order cancelled after dispatch loses its seed with no crop and no reversal,
  and the specialist potato planter is dominated by the unrestricted 8-row.

## Coverage caveats

- Only `planter_8row` is in the opening fleet (condition 65, no engine hours,
  no calibration stamp). `planter_16row` (T2, 21-day lead) and
  `potato_planter_4row` (T2, 28-day lead) require acquisition and
  `equipment_training` qualification.
- `potato_planter_4row` is referenced by no source file outside the catalog; its
  only runtime distinction is `crop_scope: ['potato']` in the shared verdict.
- Prior run replaced; its findings re-adjudicated in `findings-and-fixes.md`.
