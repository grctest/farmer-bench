# Consequence audit — oats (`oats`)

## Scope

Entity: oats, catalog id `oats`. Audits neglect, delay, mistiming, non-harvest and mis-storage of a
cool-season small grain with a 32 lb/bu basis, straw byproduct, nurse-crop companion profile and
mould-prone storage. No files outside the output directory were modified; nothing ran.

## Run identity

- Seed `42`; prompt seed sweep **not re-probed**.
- Ruleset `standard`, scenario "standard diversified farm", observability `full`, livestock `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon 365 (730 for year-boundary). `realism_v1` cool-site/wet-harvest seams: not probed.
- Runtime **not re-probed**; no tests, lint, typecheck, `lat check` or provider.

## Evidence classes

source-verified (default), committed-artifact (catalog), historical (none), runtime-probed (none).

## Overall verdict

**Partially functional.**

### Technical support

Oats has a full annual loop: catalog identity (`oats.json`), planting, GDD/stage growth,
water/N stress, harvest settlement, storage Night decay, sale. Unit handling is correct where it
matters: `BUSHEL_WEIGHT_POUNDS.oats = 32` (`core/units.ts:29-37`), `SEED_BUSHEL_CROP.oats = 'oats'`
(`seed-populations.ts:89-98`), a grain-handling profile with 32 lb/bu test weight
(`grain-handling.json:71-92`), and its own replant trigger (`timing-curves.ts:533-539`). The
principal technical friction is that the 2.5 bu/ac seed rate times an odd acreage is not a whole
number of bushels and is rejected unless the caller supplies a rounded `seedUnits`.
`straw_yielding` is honoured at harvest (`crop-completion-harvest.ts:1520-1557`).

### Economic result

Oats is priced at 400¢/bu with a 90 bu/ac ceiling and is contract-discounted (0.8× spot fallback without
a buyer, `timing-curves.ts:1041-1111`). The unharvested-carryover marker is not implemented, so
abandonment is under-priced.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- No runtime harvest or storage run.
- The nurse-crop path is a companion seam (`INTERCROP_PROFILES.oats_nurse`), not a main-crop
  oats behaviour; its interaction was not probed.
