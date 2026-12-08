# Consequence audit — winter wheat (`winter_wheat`)

## Scope

Entity: winter wheat, catalog id `winter_wheat` — the only vernalized crop, with a `year_offset = 1`
harvest. Central question: does a failed autumn stand, unmet vernalization or an unharvested mature
crop survive the Day-365 boundary instead of resetting or minting phantom grain/straw? No files
outside the output directory were modified; nothing ran.

## Run identity

- Seed `42`; prompt seed sweep **not re-probed**.
- Ruleset `standard`, scenario "standard diversified farm", observability `full`, livestock `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon 730 days for every harvest/year-boundary claim (365 for non-cross-year checks).
  `realism_v1` winter-survival seams: not probed.
- Runtime **not re-probed**; no tests, lint, typecheck, `lat check` or provider.

## Evidence classes

source-verified (default), committed-artifact (catalog), historical (none), runtime-probed (none).

## Overall verdict

**Partially functional.** (`original verdict -> enhanced verdict`: Partially functional -> Partially functional.)

Enhancement pass: 6 confirmed / 1 corrected / 0 invalidated / 1 new. W-01 is scoped to the
whole-field harvest path: the default zoned path skips the year-offset window entirely. The new
Critical is that the default zoned harvest bypasses winter-wheat settlement (straw lot, DON,
moisture, nutrient export). No runtime was re-probed.

### Technical support

Vernalization is implemented: `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600`
(`phenology.ts:134`), chill accrues at Night from soil temperature (`agronomy.ts:1996-2003`), and
`stageForStandGdd` holds the stand at `vegetative` until satisfied (`phenology.ts:588-613`). A stand
survives the year boundary because `advanceFieldCrop` only special-cases perennial life expiry and
flower cut cycles (`crop-completion.ts:1773-1852`). Cross-year harvest is advertised: the harvest
horizon is 730 days (`run-config.ts:103-116`, `registry-work-order-harvest.ts:190-203`).

### Economic result

Winter wheat can pay straw as a byproduct (`crop-completion-harvest.ts:1520-1557`) and is a
contract-discounted crop with an 0.8× spot fallback (`timing-curves.ts:1041-1111`). However, its
harvest window is anchored to a single absolute year, so a stand that misses the Jul 5–20 window in
year 1 is permanently unharvestable while still occupying the field; and in a 365-day scored run the
autumn cost is booked in year one while all revenue lands in year two.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- The prompt's "harvest near run days 551–566" is **not** what current source derives (492–507 at
  yearIndex 1, days 127–142). This is recorded as a stale-magnitude finding.
- Winter survival under `realism_v1` was not run.
