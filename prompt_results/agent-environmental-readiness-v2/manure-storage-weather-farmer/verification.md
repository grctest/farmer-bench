# Verification

Static and runtime verification on 2026-12-29 against the current `src/` and
`lat.md/` tree, plus six fixed-seed dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/manure-storage.ts#registerManureFacility` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#dailyManureKg` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/manure-storage.ts#haulManure` | yes | yes | yes | 4 |
| `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 99 |
| `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` | yes | yes | yes | 2 |
| `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG` | yes | yes | yes | 2 |
| `src/farmbench/engine/waste-system.ts#POLLUTION_RIDER_PREMIUM_RATE` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/manure-application.ts` — present
- `src/farmbench/engine/manure-management.ts` — present
- `src/farmbench/engine/manure-storage.ts` — present
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/soil-amendments.ts` — present
- `src/farmbench/engine/waste-system.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/tools/registry/manure-storage.ts` — present
- `src/farmbench/tools/registry/manure.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/environmental-systems.md#Manure management` | yes |
| `lat.md/environmental-systems.md#Manure application` | yes |
| `lat.md/environmental-systems.md#Waste handling` | yes |
| `lat.md/weather.md#Daily weather` | yes |

## Runtime probes (seed 1)

| Probe | Command | Output | Result |
|---|---|---|---|
| `probe-orientation-status.seed1.ts` | `bun .../probe-orientation-status.seed1.ts` | `.out` | `manage_manure status` exposes capacity/level/fillFraction/freeboard/daysToFull/mmpCadence/turnDue; alerts are ids only |
| `probe-accrual-single-debit.seed1.ts` | `bun .../probe-accrual-single-debit.seed1.ts` | `.out` | `dailyManureKg` 2; herd 0→1.48125; apply 1 kg → pool −1, level −1; Night does not re-debit |
| `probe-night-effects.seed1.ts` | `bun .../probe-night-effects.seed1.ts` | `.out` | overflow fine 12,000 c once (+notice); compost cured at day 61, labourHours 6.5, cure labour 13,692 c posted once |
| `probe-compost-gates.seed1.ts` | `bun .../probe-compost-gates.seed1.ts` | `.out` | no-variance effects 0.25 (runoff + window); caller boolean rejected `VALIDATION_ERROR`; state DNRV-0-0 lifts to 0.5 |
| `probe-export.seed1.ts` | `bun .../probe-export.seed1.ts` | `.out` | sell 1,000 kg at 5 km: revenue 2,000, freight 925, net 1,075; settled lot minted; bulk sale +0 c; repeat `ALREADY_SETTLED`; 24-haul cap |
| `probe-profit.seed1.ts` | `bun .../probe-profit.seed1.ts` | `.out` | 365-day control / export / compost: all actions `OK`, real cash & NAV settled |

Additional one-off verification (recorded here, not stored as output files):

- 365-day seed-1 scan of `manureWinterSpreadAssessment` for a 520 AU liquid CFO:
  `snowProhibited: 0`, `frozenProhibited: 52`, `snowProxies: 0` — confirms F-01.
- Direct `dailyManureKg` on 100 feedlot / 100 swine_sow: 2500 / 2500 — confirms F-07.
- Direct `buildCompostPile` after zeroing the herd pool: `feedstockSpeciesId:
  beef_cow_calf` — confirms F-02.
- Morning `apply_manure` with `set_field_setbacks` on F-001: warnings
  `winter_ban_window:Dec21-Apr1`, `setback_breach:house` — confirms F-05.
- Post-remediation notes: `advanceManureStorageNight` fills proportional to headroom
  (even split), status returns the previously missing fields, and both application
  paths use `context?.seed` (no hardcoded seed) — all confirmed.

## Summary

- Anchors checked: 10; missing: 0; unexported: 0
- lat.md references unresolved: 0
- Runtime probes run: 6 (all fixed seed 1)
- Findings recorded: 11 (1 High, 5 Medium, 3 Low, 2 Info)

## Implementation verification (2026-12-30)

Targeted checks for the fixes above (no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/manure-weather-readiness.test.ts` | 7 pass / 0 fail — snow branch, species mapping, opening house setback, drained-pool feedstock species, status alerts/winter/setback payload, mass-priced apply detail, facility repair NAV, sell lotId/saleSettled |
| `bun test tests/unit/manure-fixes-gates.test.ts` | 5 pass / 0 fail (fixed the winter-session clock helper to a coherent `clockAtTick`) |
| `bun test tests/unit/engine/calibrated-manure.test.ts` | 8 pass / 0 fail (snow+frozen winter warning now both reported) |
| `bun test tests/unit/tools/manure-schema-and-invariant.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/midfixes-rest-manure-power-waste.test.ts` | all pass |
| `bun test tests/unit/engine/enh-slice-04.test.ts tests/unit/engine/enh-slice-04b.test.ts tests/manure-compliance.test.ts tests/unit/final-pest-manure-waste.test.ts tests/unit/engine/manure-storage.test.ts` | all pass |
| `bunx biome check <changed files>` | 0 errors; only pre-existing `noShadow`/`useOptionalChain` warnings |

Changed source files:

- `src/farmbench/engine/manure-application.ts` — `manureSnowCoverCm` shared snow proxy.
- `src/farmbench/engine/manure-storage.ts` — shared species mapping, facility feedstock species and registration basis, `repairManureFacility`, mass-priced compost application, warnings/setback detail on apply.
- `src/farmbench/engine/soil-amendments.ts` — optional `costCentsOverride` for owned amendment mass.
- `src/farmbench/engine/scoring-nav-helpers.ts` — facility NAV reads stamped registration basis.
- `src/farmbench/engine/state/invariants-extra.ts` — validates stamped facility fields.
- `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/water-rights.ts` — opening/parcel house distance clears 90 m.
- `src/farmbench/tools/registry/manure-storage.ts` — status alert objects, winter/setback/freight reads, apply detail, `repair`, sell lot info.
- `src/farmbench/tools/registry/manure.ts` — `apply_manure` uses `weatherForField` and `manureSnowCoverCm`.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/environmental-systems.md` — `manage_manure` catalog/plumbing and new behavior docs.
- `tests/unit/manure-weather-readiness.test.ts` — new targeted regressions.

Pre-existing, unrelated: `tests/unit/manure-fixes-settlement.test.ts` still fails its two
mass-ledger-injection cases with the shared `manure storage mass is not conserved`
invariant (the test injects `levelKg` without a reconciled `massLedger`; the draw/ledger
path was not changed by this pass).
