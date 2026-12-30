# Consequence audit — strawberry planting block

Static, source-first audit of `prompts/consequences/crops/22-strawberry-planting.md` re-derived from the current tree on 2026-12-28. All prior files in this folder were replaced; `prior/` and `probes/` were not touched (neither exists).

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2` and `3`; source-only, not re-probed) |
| Ruleset | `standard` (notes where `realism_v1` matters) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for stand-loss / biennial / rollover claims |
| Inquiry | Minimal fixed-seed public-dispatcher probe — **not authorized**, so no runtime behaviour was re-probed |

## Identity and scope

- `strawberry` is a `PERENNIAL_PROFILES` block id (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`), not a `CROP_IDS` entry (`src/farmbench/catalog/schemas.ts#CROP_IDS` has no `strawberry`).
- The block is carried on `FieldState.perennialBlock` (crop id `strawberry`), its NAV structure is `PERENNIAL-<fieldId>` (`#blockStructureId`), and its harvest lot is `FRUIT-<fieldId>-<yearIndex>` (`#harvestBlock`).
- Published profile facts verified: label `Strawberry planting`, 400 chill hours, dormancy window 340–60 (wrap), thinning window 90–150, `bearingAgeYears: 1`, `biennialStrength: 0.05`, `targetCropLoadPct: 75`, 600,000¢/acre establishment, 12,000¢/acre prune, 18,000¢/acre thin, 14,000 lb/acre at 110¢/lb.
- Provisional disclosure: `FAST_BEARING_PERENNIAL_PROVISIONAL` (constant `perennial-fast-bearing-yield-price`, register tolerance 50% in `SOURCE_REGISTER`), `fastBearingProvisionalHaircutPct()`, `inHorizonSaleOutlet: 'sell_perennial_fruit'`.
- Coupling paths are parcels, owner hours, ledger/NAV, field rotation history, the frost table and buyer/disposal outlets; none is the subject.

## Evidence classes

| Class | Use |
|---|---|
| **source-verified** | Read from current `src/` on this pass: symbol, caller, branch, persisted shape, arithmetic. All findings are this class unless noted. |
| **committed-artifact** | Not relied on for this audit. |
| **runtime-probed** | None. The prompt does not authorize a dispatcher probe. |
| **historical** | Prior `prompt_results/` report (anchor-only pass) is a historical lead only. |

No claim below asserts a dispatcher run succeeded. Arithmetic labelled “source-derived” is a hand trace of current code, not a probe result.

## Overall verdict

**Partially functional.**

The core of the strawberry block works in current source: establishment is priced and NAV-bearing, pruning/thinning/harvest are windowed and paid, missed pruning and overload lower `perennialBlockFactor` under a 0.6–1.2 clamp, the provisional haircut is constant-driven and carried harvest→sale, refused `sample` grade cannot be sold, and the lot cannot be replicated or laundered through another outlet. Gaps remain in four places: (1) a refused-grade fruit lot stays at a positive book value in NAV while being unsaleable, (2) `recordBlockDiseasePressure` has no production caller so in-season disease/stand loss has no live producer, (3) `recordBlockSkippedYear` has no production caller so a skipped bearing year is not stamped at the year boundary, and (4) skipped thinning is penalised by nothing while the pre-window thinning alert mis-reports “late”.

### Technical support

- 42 source symbols across 14 files resolved; every cited `src/...ts#symbol` exists and its callers were traced.
- Every tool in `perennialBlockToolEntries` is registered and provider-visible (no gate hidden it).
- No harness-fault path was found on the success/refusal branches (missing structure is refused as `UNKNOWN_STRUCTURE`, missing cash as `INSUFFICIENT_FUNDS`, missing block as `NO_PERENNIAL_BLOCK`, duplicates as `PRECONDITION_FAILED`/`ALREADY_HARVESTED`).

### Economic result (source-derived, not probed)

On a 10-acre `open_center` strawberry established day 1 of year 0, with noise `0.97`:

- Establishment: 6,000,000¢ debited to `equipment`, credited to `cash`; `PERENNIAL-<field>` structure at condition 100, resale 6,000,000¢; NAV unchanged.
- Care: prune 120,000¢, thin 180,000¢ (posted to `labor`/`cash`, reducing NAV).
- Bearing quality factor: `0.25 + 1/(1*1.5) = 0.9167` × noise ≈ `0.889` → grade US No. 1, quantity ≈ 124,460 lb, unhaircut ≈ 13,690,600¢, provisional haircut 50% → `valueCents` ≈ 6,845,300¢.
- Missed prune: ×0.85 → ≈ 0.756 (US No. 2, grade factor 0.85), quantity ≈ 105,840 lb, haircut value ≈ 4,948,020¢.
- The handler cap is 12 owner hours/day; establish(4)+prune(2)+thin(2)+harvest(3)+remove(2) cannot all fit in one day.

Economic viability is plausible but **not re-probed**.

## Coverage caveats

- No runtime probe was run (per instruction). Timing, font/scheduler behavior and exact seeded hashes are source-derived only.
- `recordBlockDiseasePressure` and `recordBlockSkippedYear` are exported helpers with zero production callers; they are reported as gaps, not implemented consequences.
- The fruit lot is deliberately instant-sale (`FRUIT_INSTANT_SALE_BASIS`): no cooler/holding-time seam exists, so the poor-storage failure class has no engine seam to test and is reported as a documented coverage gap, not fabricated.
- No stand-loss state exists on `PerennialBlockState`.
- `realism_v1` was not run; the block seams touched are scalar and do not depend on grid/zone truth.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
