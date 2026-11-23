# Step 1 — Inventory exports and barrel-to-manifest comparison

This step inventories every authoritative public entry point and compares each barrel's runtime exports against `src/farmbench/api-manifest.json`. The manifest is generated read-only-equivalent from `index.ts` (see `scripts/generate-api-manifest.ts:14-22`: dynamic import of `index.ts`, `Object.keys(...).sort()`, `canonicalHash`). All numbers below were produced by importing the barrels with the repository's Bun toolchain at `/workspace/.tools/bun` and comparing `Object.keys` sets; no repository file was written.

## 1.1 Authoritative entry points

| File | Lines | Role (per `lat.md/api-barrels.md`) | Re-exports |
|---|---|---|---|
| `src/farmbench/index.ts` | 1-14 | Package root / public router | `public/catalog.ts`, `public/config.ts`, `public/core.ts`, `public/engine.ts`, `public/ops-config.ts`, `public/persistence.ts`, `public/providers.ts`, `public/runner.ts`, `public/season.ts`, `public/tools.ts`, `public/validity.ts` |
| `src/farmbench/public-engine.ts` | 1-9 | Engine-only top-level surface | the 7 `public/engine-*.ts` facets |
| `src/farmbench/ops-surface.ts` | 1-8 | Operational surface for the CLI | `ops-config.ts`, `ops-runner.ts`, `ops-season.ts`, `ops-tools.ts`, `ops-validity.ts` |

All three carry `// @lat: [[api-barrels#API barrels#Top-level barrels]]` backlinks (`index.ts:1`, `public-engine.ts:1`, `ops-surface.ts:1`). `index.ts:2` and `ops-surface.ts:2` additionally backlink `public-api#Public API and runtime#API surface`.

## 1.2 `public/` barrel inventory

`src/farmbench/public/` contains 27 barrel files. Grouping by the document's taxonomy:

- **Engine aggregate:** `engine.ts` (916 lines — explicit type list at `:3-253`, explicit value list at `:254-916`, sourced mostly from `../public-engine.ts` with a direct `engine/advisories.ts` import at `:3-11`).
- **Engine facets (7):** `engine-core.ts` (222 lines), `engine-finance.ts` (288), `engine-livestock.ts` (17), `engine-markets.ts` (77), `engine-operations.ts` (275), `engine-production.ts` (119), `engine-misc.ts` (105).
- **Domain barrels (9):** `catalog.ts` (140), `config.ts` (8, logging only), `core.ts` (105), `persistence.ts` (44), `providers.ts` (72), `runner.ts` (2, alias), `season.ts` (3, alias), `tools.ts` (2, alias), `validity.ts` (2, alias).
- **Operations facets (6):** `ops-config.ts` (9), `ops-runner.ts` (215), `ops-season.ts` (78), `ops-tools.ts` (10), `ops-validity.ts` (46), `ops.ts` (3, alias of `ops-surface.ts`).

Every barrel opens with a `/** Generated ... */` doc comment and an `@lat` backlink; e.g. `engine-core.ts:1-2`, `ops-config.ts:1-2`, `catalog.ts:1-2`. No barrel-generator script exists under `scripts/` (the only API generator is `scripts/generate-api-manifest.ts`), so these "generated" lists are effectively hand-maintained.

## 1.3 Barrel-to-manifest comparison (runtime values)

Manifest metadata: `schemaVersion: 1` (`api-manifest.json:2`), `exports.length === 1000` (`:3-1004`), `fingerprint: 66ec2dfc125acd1d598f2620efe9c8cb42844b84c180f9ce962959641e6510d4` (`:1005`).

| Barrel | Runtime exports | Symbols absent from manifest |
|---|---|---|
| `index.ts` | 1000 | **0** — exact set equality with manifest |
| `public-engine.ts` | 668 | **7** (see 1.4) |
| `ops-surface.ts` | 160 | 0 |
| `public/engine.ts` | 663 | 0 |
| `public/catalog.ts` | 67 | 0 |
| `public/config.ts` | 1 | 0 |
| `public/core.ts` | 64 | 0 |
| `public/persistence.ts` | 22 | 0 |
| `public/providers.ts` | 23 | 0 |
| `public/runner.ts` / `ops-runner.ts` | 104 / 104 | 0 |
| `public/season.ts` / `ops-season.ts` | 34 / 34 | 0 |
| `public/tools.ts` / `ops-tools.ts` | 6 / 6 | 0 |
| `public/validity.ts` / `ops-validity.ts` | 12 / 12 | 0 |
| `public/ops-config.ts` | 4 | 0 |
| `public/ops.ts` | 160 | 0 (not reachable from `index.ts`, see 1.5) |
| `engine-core.ts` | 89 | 0 |
| `engine-finance.ts` | 193 | 0 |
| `engine-livestock.ts` | 11 | **7** (same 7 as `public-engine.ts`) |
| `engine-markets.ts` | 49 | 0 |
| `engine-operations.ts` | 183 | 0 |
| `engine-production.ts` | 76 | 0 |
| `engine-misc.ts` | 67 | 0 |

`ops-surface.ts` is fully covered by `index.ts` because `index.ts:8` re-exports `ops-config.ts` directly and `index.ts:11-14` re-export the thin `public/runner.ts`, `public/season.ts`, `public/tools.ts`, `public/validity.ts` aliases that forward to the remaining four ops facets.

## 1.4 The seven-symbol engine-surface gap (key finding)

`public/engine-livestock.ts:7-17` exports these seven live symbols from `engine/livestock-depth.ts` and `engine/livestock-ration.ts`:

- `COLD_DANGER_WINDCHILL_C`, `HEAT_DANGER_THI`, `coldStressIndex`, `heatStressIndex`, `stressIsDangerous` (`engine-livestock.ts:7-13`)
- `heatFertilityFactor`, `heatIntakeFactor` (`engine-livestock.ts:14-17`)

They are re-exported by `public-engine.ts` (which aggregates all engine facets). However `public/engine.ts` — the barrel that `index.ts:7` actually re-exports — omits all seven from its explicit value list (`:254-916`). Confirmed by set arithmetic: `public-engine.ts − public/engine.ts = {those 7}`; none of the seven appear in `index.ts` or `api-manifest.json`. `scripts/generate-api-manifest.ts:18` only sees `Object.keys(index.ts)`, so the gap is invisible to `api:check`. `typedoc` is also pointed at `index.ts` (`package.json:29`), so these symbols are absent from generated docs. These are not dead code: `engine/livestock-tick.ts:55,59,175-176`, `engine/observe-views.ts:83-86,1231-1244`, `tools/registry/foundation.ts:33-37,344-358`, `engine/livestock-husbandry.ts:28,392` and `tools/livestock/registry-livestock-husbandry.ts:41,471` import them. None is in `scripts/unused-exports-baseline.json`.

Reciprocally, `public/engine.ts:3-11` exports `advisorAdvice` and `standingRating` (and the `AdvisorReport`/`StandingBand`/`StandingReport` types) directly from `engine/advisories.ts`; these two values are **absent from `public-engine.ts`**, so the documented "engine-only surface" is missing them. Set arithmetic: `public/engine.ts − public-engine.ts = {advisorAdvice, standingRating}`.

## 1.5 Redundant / unreachable barrels

- `public/ops.ts:3` is `export * from '../ops-surface.ts';`, but `index.ts` never re-exports `public/ops.ts` — its content reaches the root via the four domain aliases plus `ops-config.ts`. `ops.ts` has no importer anywhere in `src/`, `scripts/`, or `tests/`.
- `public-engine.ts` is imported only by `public/engine.ts` (`:253` value re-export), and `ops-surface.ts` only by `public/ops.ts`. They are nevertheless documented as top-level entry points (`lat.md/api-barrels.md:11`) and recognized as barrels by the orphan checker (`scripts/check-orphan-modules.ts:11-15`).

## 1.6 What the manifest does not capture

The manifest records **runtime value names only**. It has no representation for the exported interfaces/type aliases: a parse of the `public/*.ts` barrels counts 658 `export type { ... }` name entries (with overlap across the aggregate and facet lists; e.g. `public/engine.ts:3-253` alone lists 243, `ops-runner.ts:3-51` lists 51, `providers.ts:5-15,24-31,55-64` lists 29). `lat.md/public-api.md:11` says the manifest "pins the generated API shape," but shape/type changes are not pinned. `schemaVersion: 1` has no field for them. See finding F-04.
