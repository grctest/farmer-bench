# Verification

Verification pass: 2026-12-29, against the current `src/` and `lat.md/` tree, with
fixed-seed `--seed 1` dispatcher probes recorded in `probes/`.

> **Post-implementation update (2026-12-31):** the original audit evidence below is
> retained as the pre-fix record. Current post-fix commands and results are in
> [Post-implementation verification (2026-12-31)](#post-implementation-verification-2026-12-31).

## Evidence classes used

- `source-verified`: read the file/symbol and checked the implementation.
- `caller-verified`: traced the exported engine helper to its live tool/registry caller.
- `runtime-probed`: executed a fixed-seed (`--seed 1`) dispatcher probe and saved JSON
  output in `probes/`.
- `reference-artifact`: read the committed `docs/reference/scripted-year-baseline.json`.

## Source anchors (existence, export, live callers)

| Anchor | File | Exported | Live caller chain |
|---|---|---|---|
| `processValueAddedBatch` | `src/farmbench/engine/value-added-processing.ts:945` | yes | `tools/registry/value-added-processing.ts:145` (`process_value_added_batch`) |
| `applyDigestate` | `src/farmbench/engine/diversified-enterprises.ts:1822` | yes | `tools/registry/diversification.ts:428` (`apply_digestate`) |
| `convertFieldToEnergy` | `src/farmbench/engine/diversified-enterprises.ts:823` | yes | `tools/registry/diversification.ts:263` (`convert_field_to_energy`) |
| `processHarvestLot` | `src/farmbench/engine/postharvest.ts:508` | yes | `tools/registry/crop-animal-expansion.ts:117` (`process_harvest_lot`) |
| `consumeInventoryQuantity` | `src/farmbench/engine/storage-logistics.ts:1036` | yes | `value-added-processing.ts:1149`, `diversified-enterprises.ts:1874`, `markets.ts:1074`, `flower-enterprise.ts:746`, `forage.ts:844,898`, `perennial-blocks.ts:1215,1299`, `tools/registry/markets-specialty.ts:1289,1710,1746` |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | yes | `tools/registry/observe.ts` (`get_observation`), `runner/play.ts:176`, `runner/delegation.ts:123`, `validity/performance.ts:188` |
| `buildProcessingLine` | `value-added-processing.ts:785` | yes | `tools/registry/value-added-processing.ts:106` |
| `buildPostharvestLine` | `postharvest.ts:368` | yes | `tools/registry/crop-animal-expansion.ts:91` |
| `buildDigester` | `diversified-enterprises.ts:1331` | yes | `tools/registry/diversification.ts:368` |
| `settleBiogasRevenue` | `diversified-enterprises.ts:1467` | yes | `tools/registry/diversification.ts:393` |
| `settleEnergyContracts` | `diversified-enterprises.ts:1061` | yes | `tools/registry/diversification.ts:316` and Night system `engine/systems.ts:180` |
| `advanceProcessingNight` | `value-added-processing.ts:1299` | yes | `engine/labor-system.ts:565` |
| `advancePostharvestNight` | `postharvest.ts:759` | yes | `engine/labor-system.ts:567` |
| `disposeExpiredFinishedGood` | `value-added-processing.ts:1413` | yes | `tools/registry/value-added-processing.ts:336` |
| `disposeExpiredGradedLot` | `postharvest.ts:818` | yes | `tools/registry/value-added-processing.ts:335` |
| `gradedLotSaleGate` | `value-added-processing.ts:486` | yes | `settlement-guard.ts:74`, `market-channels.ts:893`, `markets.ts:202,228,1479`, `community.ts:418` |
| `finishedGoodSaleGate` | `value-added-processing.ts:667` | yes | `markets.ts:201,255`, `market-channels.ts:916`, `markets-specialty.ts:1007`, `community.ts:432` |
| `lotSettlementGuard` | `tools/settlement-guard.ts:56` | yes | `community.ts:617,1514`, `markets.ts:270,1234`, `logistics.ts:1631`, `markets-tool-sell-spot.ts:447`, `markets-specialty.ts:986` |
| `byproductSaleGate` | `diversified-enterprises.ts:332` | yes | `settlement-guard.ts:87`, `markets-specialty.ts:929`, `market-channels.ts:509` |
| `creditStandalonePowerSurplus` | `engine/power-system.ts:691` | yes | advisory only (documented) — no posting caller; exposed as explicit advisory on `get_enterprise_status` |

No cited symbol was found with zero callers. The only advisory helper named in the docs
(`creditStandalonePowerSurplus`) is explicitly documented as advisory.

## lat.md references checked

- `lat.md/crop-operations.md#Value-added processing` — exists.
- `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` — exists.
- `lat.md/enterprise-economics.md#Diversified enterprises` — exists.
- `lat.md/crop-operations.md#Hauling and storage` — exists.
- Also read for context: `lat.md/simulation.md`, `lat.md/invariants.md`,
  `lat.md/state-model.md`, `lat.md/provenance-integrity.md`, `README.md`.

## Fixed-seed probes (`--seed 1`)

| Probe | File | What it proves |
|---|---|---|
| 01 | `probes/probe-01-orientation.seed1.ts` | inventory lots, lines/profiles, enterprise status and enabling tools are exposed before transformation |
| 02 | `probes/probe-02-value-added.seed1.ts` | one raw lot → one output; source consumed once; no reprocess; partial capacity; tiny lot rejected; sale settles |
| 03 | `probes/probe-03-postharvest.seed1.ts` | one graded lot; source cleared; second pass refused (surfaced as HARNESS_ERROR); partial pass; no zero residue |
| 04 | `probes/probe-04-diversified.seed1.ts` | field-to-energy consumes field once / no phantom lot / day-gated energy settlement once; biogas digestate mint-once and 25 consume steps until INVENTORY_SHORT; digestate not sellable |
| 05 | `probes/probe-05-inventory-consumption.seed1.ts` | `consumeInventoryQuantity` decrements once, removes full lot, rejects overdraw/zero/negative/unknown; public sale consumes exactly once |
| 06 | `probes/probe-06-no-double-mint.seed1.ts` | final sale removes lot; expired graded refused at two outlets; provenance loss after source removal; unregistered codes triggered |
| 07 | `probes/probe-07-loop-reconciliation.seed1.ts` | real 1-day dispatcher loop, reflection close, settlement, ledger balance, committed seed-1 reference attempt |

All probes were run on 2026-12-29 with the repo's `bun` runtime and seed `'1'`. The
production `src/` tree was not modified during probing.

## Fixtures and limitations

- Probes inject synthetic raw lots (`L-RAW-TOMATO`, `L-RAW-CORN`, `L-RAW-POTATO`,
  `L-RAW-MILK`, `L-RAW-TOMATO-BIG`, `L-TINY-TOMATO`, `L-ZERO-VALUE`, `L-BAD-UNIT`) and
  move the clock with `clockAtTick` to published settlement days or for digestate
  depletion. These fixtures are test inputs, not claims about the unfixtured opening
  state. Probe 04 also calls real `buy_livestock`, `build_digester`,
  `settle_biogas_revenue`, `convert_field_to_energy`, `settle_energy_contracts` and
  `apply_digestate`; probe 07 drives real `end_phase`/`end_day` transitions.
- **Full 365-day live dispatcher year not replayed.** The parent instruction notes
  ~10s+ per simulated day; a continuous 365-day dispatcher run is impractical here.
  Probes 04 and 07 use ~10–16s each for short fixtures. Year-scale evidence is
  represented by the committed `docs/reference/scripted-year-baseline.json` seed-1
  attempt, which reports `harvestedCropLots: 0` (so it does not exercise the
  output-feeds loop). This is a recorded limitation, not a passing claim.
- No pre-existing `prior/` or `probes/` contents were overwritten; `probes/` was newly
  populated with the probe files listed above. The report files in this folder were
  overwritten; `src/`, tests, catalogs, config and `lat.md/` were not changed.

## Boundary-code checks

**Pre-fix (2026-12-29):** `isKnownToolCode` (probe 06) returned false for
`ALREADY_GRADED`, `INVALID_UNIT`, `NO_PROVENANCE` and `NO_CONTRACT`, and the dispatcher
turned those refusals into `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts` around
line 1615). See finding F1.

**Post-fix (2026-12-31):** `NO_CONTRACT` was already registered; `ALREADY_GRADED`,
`INVALID_UNIT` and `NO_PROVENANCE` are now in both `TOOL_RESULT_CODE_LITERALS` and
`DOMAIN_REJECTION_CODES`, so `isKnownToolCode` and `isDomainRejectionCode` return true
and the dispatcher surfaces them as domain rejections.

## Limitations of the verdict

- The specialty-contract outlet was not executed end-to-end (requires a programme
  contract); its graded gate was verified by reading
  `src/farmbench/tools/registry/markets-specialty.ts`.
- The `settle_elevator` path was not executed end-to-end (requires hauled grain); its
  graded gate was verified in `src/farmbench/tools/registry/logistics.ts`.
- No full-year `applyDigestate` / energy year rollover was replayed; the once-key and
  day-gate code were read and a same-year re-call was probed (`ALREADY_SETTLED`).

## Post-implementation verification (2026-12-31)

Exact commands run against the fixed tree and their outcomes:

| Command | Result |
|---|---|
| `bun test tests/unit/output-feeds-enterprise-fixes.test.ts` | PASS — 9 tests, 46 assertions (F1, F2, F3, F4, F5, F7, F8) |
| `bun test tests/unit/engine/value-added-processing.test.ts` | PASS — 9 tests, 58 assertions |
| `bun test tests/unit/engine/v6-food-safety-traceability.test.ts` | PASS — 13 tests, 50 assertions |
| `bunx biome check <7 touched files>` | PASS — 0 errors, 7 pre-existing style warnings |
| `bun test tests/unit/tools/result-code-inventory.test.ts` | 1 pass / 1 fail — pre-existing: 23 unrelated handler codes are unregistered in the current tree; none of F1's codes are in that diff |
| `bun run types` | Environment-limited: `tsc --noEmit` was terminated after 90s (`SIGTERM`) |
| Reference artifact read (`docs/reference/scripted-year-baseline.json`, seed 1) | Confirmed unchanged: `harvestedCropLots: 0`, `outcome: completed` (F6 documented, not regenerated) |

Files changed by the implementation:

- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/engine/value-added-processing.ts`
- `src/farmbench/engine/food-safety.ts`
- `src/farmbench/engine/postharvest.ts`
- `src/farmbench/tools/registry/diversification.ts`
- `src/farmbench/runner/dispatcher.ts`
- `tests/unit/output-feeds-enterprise-fixes.test.ts` (new regression suite)

`lat.md/` was not changed: the implemented behavior does not falsify any existing
lat.md claim, so `lat check` was not run.

