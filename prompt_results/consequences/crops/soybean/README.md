# Consequence audit — soybean (`soybean`)

## Scope

Entity: soybean, catalog id `soybean`. Audits neglect, delay, mistiming, non-harvest and mis-storage
as both a harvested oilseed and a rotation partner (N credit + quality credit). No files outside the
output directory were modified; nothing was executed.

## Run identity

- Seed `42`; prompt seed sweep **not re-probed**.
- Ruleset `standard`, scenario "standard diversified farm", observability `full`, livestock `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon 365 (730 for rotation/year-boundary). `realism_v1` pollination seam: not probed.
- Runtime **not re-probed**; no tests, lint, typecheck, `lat check` or provider.

## Evidence classes

source-verified (default), committed-artifact (catalog), historical (none), runtime-probed (none).

## Overall verdict

**Partially functional.** (`original verdict -> enhanced verdict`: Partially functional -> Partially functional; the new Critical zoned-harvest finding caps the technical-support result below.)

### Enhancement pass

Re-verified against current source: 6 findings confirmed, 0 corrected, 0 invalidated, 1 new
(NEW-01, Critical: the default zoned harvest path bypasses soybean settlement, including the
legume N credit, calibrated shatter and moisture grade). No runtime was re-probed.

### Technical support

Soybean has a complete harvested-crop loop: catalog identity (`soybean.json`), planting, GDD/stage
growth, water/N stress, pollination sensitivity as `light` (`bees.ts:630`, `:655`), harvest with
shatter and wet-loss pricing (`crop-completion-harvest.ts:357-608`), storage Night decay
(`drying.ts:388-419`), and graded settlement (`market-sale-paths.ts:474`, `elevator.ts:916`). Its
rotation role is live: the 40 lb/ac legume credit is banked into the field's own soil at harvest
(`crop-completion-harvest.ts:616-641`) and a legume predecessor grants a +2% quality credit
(`field-history.ts:61-74`). Gaps are carryover/penalty wiring, not the core loop.

### Economic result

Soybean is economically real (70 bu/ac, 1150¢/bu) and the rotation benefit is genuinely applied to
soil rather than merely noticed. But an unharvested soybean year leaves no carryover penalty and can
be terminated for free, so the "rotation partner failure is consequential into next year" claim is
only partly true.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Pollination and late-autumn moisture seams under `realism_v1` were not run.
- Not every specialty or food-grade outlet was individually traced; grade truth at settlement is.
