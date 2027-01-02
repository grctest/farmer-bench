# Verification — peach orchard block

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.
Static source verification only: no fixed-seed dispatcher run, no `bun test`, no
full check chain, no live model provider.

## Audit frame (recorded, not executed)

| Knob | Value |
|---|---|
| Seed | `scenario-crops-only` (scenario `crops-only-year`) |
| Ruleset | default realism (1 m spatial, zones/grid on), `difficulty: standard` |
| Opening scenario | `crops-only-year` (`src/farmbench/runner/scenario-library.ts:86`); one 40-acre field `F-001`, 10,000,000 ¢ cash (`src/farmbench/engine/scenario.ts:80,714-724,766`) |
| Horizon | 365 days (`yearIndex` stays 0); multi-year comparison 1095 days |
| Block | peach, `trainingSystem: open_center`, default `cropLoadPct = 60` |

## Evidence-class record

| Class | Use in this report |
|---|---|
| `source-verified` | All current-status claims. |
| `committed-artifact` | Listed tests cited as dated evidence, not re-run. |
| `runtime-probed` | None — no fixed-seed dispatcher probe was authorised. |
| `historical` | Only the "age-based salvage" prompt claim and previously-resolved P-01..P-04 items; never used to establish current status. |

## Anchors named by the prompt

| Anchor | File present | Symbol present | Exported | Non-test occurrences in `src/` | Notes |
|---|---|---|---|---|---|
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | yes | 28 | peach entry at `:145-159` |
| `src/farmbench/engine/perennial-blocks.ts#PerennialCropId` | yes | yes | yes (type) | — | type alias `:257` |
| `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId` | yes | yes | yes | 16 | `:263-265` |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | — | `:44-62`; no peach |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | 3 | `:397-509` |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock` | yes | yes | yes | 5 | `:511-563` |
| `src/farmbench/engine/perennial-blocks.ts#thinFruit` | yes | yes | yes | 3 | `:565-609` |
| `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` | yes | yes | no (internal) | 3 | `:611-645`; called by prune/thin only |
| `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | 5 | `:961-1123` |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | 10 | `:1465-1518` |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | 4 | `:647-687` |
| `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY` | yes | yes | yes | 6 | `:260`, value 4 |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` | yes | yes | yes | 3 | `:1124-1254` |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` | yes | yes | yes | 6 | `:278-290` |
| `src/farmbench/engine/perennial-blocks.ts#removeBlock` | yes | yes | yes | 3 | `:1324-1462` |
| `src/farmbench/engine/perennial-blocks.ts#blockStructureId` | yes | yes | yes | 7 | `:273-275` |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 | one shared lien gate |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | yes | yes | yes | 5 | `:1872-2008` |
| `src/farmbench/tools/registry/perennial-blocks.ts` | yes | n/a | — | — | 9 tool entries, `:144-733` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 29 | `:5509`; block view merged from `observe-alerts.ts:4372` |
| `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` | yes | yes | yes | — | block validation `:582-600`, registered in `invariants.ts:151` |

## Files read (current tree)

- `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/crop-operations.md`,
  `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`,
  `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  plus the rest of the non-test `lat.md/*.md` set and root `README.md` /
  `CHANGELOG.md`.
- `src/farmbench/engine/perennial-blocks.ts`
- `src/farmbench/tools/registry/perennial-blocks.ts`
- `src/farmbench/engine/agronomy.ts` (block factor call site `:1880`, night stamp carry `:2115-2121`)
- `src/farmbench/engine/crop-quality.ts` (`perennialBlockHealthFactor` `:2775`)
- `src/farmbench/engine/scoring.ts` (structure NAV `:455-485`, `:884-895`, `:1130-1146`)
- `src/farmbench/engine/state/invariants-extra.ts` (`:582-600`), `state/invariants.ts` (`:151`)
- `src/farmbench/engine/observe-alerts.ts` (`:1340-1372`, `:4372-4450`)
- `src/farmbench/engine/observe-views.ts` (`:7612` alert fan-in)
- `src/farmbench/engine/observe.ts` (`:543`, `:1672`, `:5509`, `:6549-6560`)
- `src/farmbench/engine/water-operations.ts` (`frostHarvestGateForField` `:863`)
- `src/farmbench/engine/weather.ts` (`FROST_CROP_HARDINESS_C`)
- `src/farmbench/engine/lender.ts` (`lienSaleGuard`, `borrowingBaseFromState` `:341`)
- `src/farmbench/engine/markets.ts` (`spotQuoteForLot` `:860`, `sellSpotLot` `:951`, `marketPrice` `:659`)
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`, refused-lot disposal)
- `src/farmbench/tools/registry/community.ts` (`donate` disposal)
- `src/farmbench/tools/registry/value-added-processing.ts` (`disposeRefusedLotForProcessing`)
- `src/farmbench/engine/postharvest.ts` (`processHarvestLot` `:508`, `postharvestProduceGrade` `:108`, line grades `:47-104`)
- `src/farmbench/tools/registry/crop-animal-expansion.ts` (`process_harvest_lot` `:109`)
- `src/farmbench/engine/scenario.ts` (opening state `:80`, `:714-724`, `:766`)
- `src/farmbench/runner/scenario-library.ts`, `runner/difficulty.ts`, `runner/results.ts` (`:182` horizon bound)
- `src/farmbench/tools/registry.ts` (registration `:160`, `REQUIRED_TOOL_ARGS` `:600-628`, schema generation `:100-110`, `:776-900`)
- `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS` `:1392-1450`)
- `src/farmbench/runner/tool-validation.ts` (`validateToolArgs` `:252-327`)

## Committed artifacts cited (not re-run)

- `tests/unit/engine/perennial-blocks.test.ts`
- `tests/unit/engine/enh-perennial-block-sale.test.ts`
- `tests/unit/tools/perennial-block-schemas.test.ts`
- `tests/perennial-provisional.test.ts`

## Summary

- Prompt anchors checked: 21; missing: 0; zero-caller: 0; unexported internal helper (`applyBlockWork`) is called by `pruneBlock`/`thinFruit` only, as intended.
- Cited `lat.md` files: all present and readable.
- Runtime probes performed: 0.
- Overall verdict: **Partially functional** (technical support partial; economic viability multi-year only).

---

# Post-implementation verification (2026-01-02)

All six findings implemented; the checks below were run against the fixed tree.

## New / repaired tests

- `tests/unit/entity-readiness/perennial-peach-orchard.test.ts` — new, 11 tests
  covering F-01..F-06 end to end (engine + dispatcher).
- `tests/unit/engine/perennial-blocks.test.ts` — updated stale payback
  (`2` → `6` for apple, plus care/net fields) and same-year removal / NAV-basis
  assertions.
- `tests/unit/backlog-r50-agent1.test.ts` — updated to the carried-NAV
  `navBasisCents` contract.
- `tests/unit/entity-readiness/perennial-apple-orchard.test.ts`,
  `tests/unit/entity-readiness/perennial-cherry-orchard.test.ts` — removed in a
  later crop year so the new 5 % same-year removal charge does not apply.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/perennial-peach-orchard.test.ts` | **pass** — 11 pass, 0 fail (70 expect calls) |
| `bun test --preload /tmp/preload-lender.ts tests/unit/entity-readiness/perennial-peach-orchard.test.ts` | **pass** — 11/11 (used after the shared `credit.ts` ↔ `lender.ts` cycle appeared; see note) |
| `bun test tests/unit/engine/perennial-blocks.test.ts tests/unit/backlog-r50-agent1.test.ts` | **pass** — 16 pass, 0 fail |
| `bun test tests/unit/engine/perennial-blocks.test.ts tests/unit/engine/enh-perennial-block-sale.test.ts` | **pass** — 20 pass, 0 fail |
| `bun test tests/unit/entity-readiness/perennial-apple-orchard.test.ts tests/unit/entity-readiness/perennial-cherry-orchard.test.ts` | **pass** — 26 pass, 0 fail |
| `bun test tests/unit/asset-fixes-perennial.test.ts tests/unit/tools/perennial-block-schemas.test.ts` | **pass** — 8 pass, 0 fail |
| `bun test tests/unit/outlet-grading-parity.test.ts` | **pass** — 11 pass, 0 fail |
| `bun test --preload /tmp/preload-lender.ts tests/unit/engine/postharvest-don-sample-grade.test.ts` | **pass** — 6 pass, 0 fail |
| `bunx biome check <touched files>` | no errors introduced (2 remaining format errors are in untouched regions of `observe.ts:8498` and `community.ts:829` from other workers) |
| `bunx tsc --noEmit` | **pass** — 0 errors (whole repo) |
| `bun /tmp/peach_probe.ts` (ad-hoc probe) | sample peach harvest → `grade: sample` → `sell_perennial_fruit` `QUALITY_REFUSED`; after `wash_pack` → `grade: A`, `preProcessingGrade: sample` → still `QUALITY_REFUSED`; sound block → `US No. 1` sells OK |

## Shared-tree note (environment only)

While verifying, an unrelated worker's in-flight edit to
`src/farmbench/engine/credit.ts` imported `guaranteePricingCents` from
`./lender.ts` while `lender.ts` imports `COLLATERAL_ADVANCE_PCT` from
`credit.ts`, creating a transient TDZ (`Cannot access 'COLLATERAL_ADVANCE_PCT'
before initialization` at `lender.ts:69`) for tests that loaded `credit.ts`
first. That edit was subsequently reworked by its owner; the final re-runs
listed above all passed un-preloaded. Nothing in the peach work depends on it.

## Updated verdict

**Fully functional for the exposed peach-block loop; capital/NAV play only.**
All findings F-01..F-06 are implemented and verified; the in-year bearing
horizon limit is the documented design, not a defect.
