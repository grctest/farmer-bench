# Consequence audit - fish pond (`fish` enterprise)

Source-first audit of the bounded aquaculture enterprise: pond capital and
structure condition, stocking, water/oxygen, disease, ration, daily mortality,
grade, harvest work order, sale, lien gate, ledger and NAV, including the
year-boundary carry-over.

## Scope

- `fish` is **not** an `ANIMAL_ID`. `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`
  (lines 319-329) omits it and `#ClosedAnimalIdSchema` (line 344) rejects it at
  runtime; `src/farmbench/catalog/animals.ts#parseAnimalCatalog` validates only
  catalog species. `fish` exists only as an enterprise/product id and as the
  work-order `cropId` (`createFishHarvestWorkOrder`,
  `src/farmbench/engine/animal-enterprises.ts:791`).
- Implementation: `src/farmbench/engine/animal-enterprises.ts` (pond state,
  constants, build/stock/care/aerate/treat/repair, Night advance, harvest,
  sale), `src/farmbench/tools/registry/crop-animal-expansion.ts` (public tool
  entries), `src/farmbench/engine/systems.ts` (Night registration),
  `src/farmbench/engine/lender.ts#fishLienSaleGuard`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `src/farmbench/engine/scoring.ts#pondStructureConditionCents`.
- Pond ids are generated (`POND-<yearIndex>-<n>`,
  `animal-enterprises.ts:1157`) and fish lot ids are
  `FISH-<pondId>-<year>-<day>` (`animal-enterprises.ts:1355-1358`); both come
  from persisted state, never from a caller.
- Upkeep surface: `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`
  (`care`/`aerate`/`treat`/`repair`), `create_fish_harvest_work_order`,
  `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`,
  `advance_aquaculture_night` (read-only preview). There is no fish buyer lane
  and no pond-removal tool.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, not executed |
| Ruleset | Prompt default `standard`; **current source pins `realism_v1`** in `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 233) |
| Opening scenario | Canonical `buildStartingState`: one leased parcel, 10,000,000c cash, no pond, no `labour`, no `water` seam (source-verified) |
| Observability / detail | `full` / prompt default `herd`; **source default `individual`** (`resolveLivestockDetail`, line 139) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for year-boundary pond carry-over |

No runtime probe was authorized or executed. No tests, lint, typecheck or
`lat check` were run.

## Evidence classes

- **source-verified** - read in `src/farmbench/**` at the cited symbol/line.
- **committed-artifact** - `lat.md/**`, `README.md`, `CHANGELOG.md`, catalog
  data and committed tests.
- **runtime-probed** - none in this audit.
- **historical** - prior `prompt_results/` reports, used as leads only.

A helper, constant, notice or schema without a live caller is not an
implemented consequence.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Every pond verb is registered
  and callable, and the Night settlement is wired into the standard tick. But
  the only public path that could produce a fish lot - activating the fish
  harvest work order - is refused: no machine in the catalog covers crop
  `fish`, so `machineCapabilityVerdict` returns `IMPLEMENT_INCOMPATIBLE` and
  `harvestFishPond` (`WORK_ORDER_NOT_ACTIVE`) can never run through the
  dispatcher (Critical, FB-FISH-01). The pond structure is also sellable while
  the pond stays operational (High, FB-FISH-02), and many fish refusal codes
  are unregistered so the dispatcher converts them to `HARNESS_ERROR`
  (High, FB-FISH-03).
- **Economic result: partially functional, with the public revenue path
  blocked.** Engine-level settlement is coherent when a caller forces the
  order active (the committed tests do exactly that), but from public tools no
  fish can be harvested or sold. Derived from published constants, a 1-acre
  cycle at the 500-fingerling cap costs 150,000c to stock and roughly
  15,000c of care plus 40,000c of repair, while at ~45-55% survival it returns
  ~146,000-206,000c before grade; at B grade that is break-even to negative.
  Pond structure wear zeroes the 400,000c/ac resale basis in about 50 stocked
  nights while a full repair costs 40,000c, so the structure is the dominant
  NAV lever and is far cheaper to repair than to replace. The published
  "positive margin" comment prices only fingerling/feed, not care, wear or the
  forced-liquidation 0.5 structures haircut.

## Coverage caveats

- No runtime evidence: seeded mortality, water shortage, grades, prices and
  NAV deltas in this audit are derived from source constants, not executed.
- The prompt defaults (`standard`, `herd`) differ from the current source
  defaults (`realism_v1`, `individual`); both are recorded above. Weather and
  drought seams matter more under the source default.
- `fish` is an enterprise/product id, not a catalog species; no disease,
  species or grade was invented. The implemented disease seam is the numeric
  `diseasePressurePct` (`pondDiseasePressure` + `POND_DISEASE_ALERT_PCT`), not a
  named fish pathogen.
- `FISH_GRADE_MULTIPLIER` is distinct from the general
  `market-sale-paths.ts#GRADE_MULTIPLIERS`; the honey `buyerChannelGate` is
  honey-only and is not transferred to fish.
- Prior fish audits are historical leads only; see
  `findings-and-fixes.md#resolved-since-prior-audit`.
