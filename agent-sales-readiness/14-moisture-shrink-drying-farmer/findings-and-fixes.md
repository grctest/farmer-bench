# Findings and fixes — moisture-shrink-drying farmer

Severity-ranked findings from a source-verified audit of the moisture-to-money loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, work-order binding, settlement ledger postings, simulation systems, public barrels and input-schema fallbacks were checked. Runtime evidence is limited to what actually happened: a `--seed 1` no-op run succeeded, while the `scripted_farm_year` driver crashed with `Canonical JSON does not allow values of type undefined` on both available bun binaries (the documented `EIO reading .../rng.ts` did not reproduce). Profit findings therefore rest on the committed `docs/reference/scripted-year-baseline.json`; no probe result is fabricated and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `moistureDiscountCents` and `drydownMoisture` are published as live wet-grain mechanics but have zero production callers (tests only). | 2, 3 |
| F-02 | **High** | Wet-grain value actually moves via shrink + drying + grade, so an agent following the docs prices a wet lot wrongly; two moisture standards coexist. | 3, 6 |
| F-03 | Medium-High | `buildObservation` surfaces no moisture, shrink, drying, grade or grain-sale opportunity; no pre-sale quote tool. | 1, 2, 6 |
| F-04 | Medium | `elevatorSettlementCents`, `selectElevatorBuyer`, `gradeDiscountTableCents` are documented/re-exported but never invoked. | 5, 6 |
| F-05 | Medium | The `dryingFeePaidCents` no-double-charge credit is read but never written anywhere in `src/`. | 4, 5, 7 |
| F-06 | Low | `inspect` is untyped in the generated fallback schema; `"true"` validates but never triggers the defect reveal. | 1, 6 |
| F-07 | Info (probe limitation) | Documented EIO did not reproduce; no-op seed-1 probe succeeded, scripted driver failed with a canonical-JSON `undefined` error, so no runtime moisture cash delta was observed. | 7, 8 |
| F-08 | **Critical** | No fixed seed is profitable and the validity doc contradicts the committed artifact; moisture reachability cannot move the score band. | 8 |
| F-09 | Info (works) | Shrink bushels, drying cents, grade haircuts, dockages, buyer standing, receivables and cash/NAV are genuinely settled on live paths. | 5, 6, 8 |
| F-10 | Info (works) | `estimateDrying`, `dryGrainLot`, `grainGradeAfterDrying` and `aerateGrainLot` are reachable tools that mutate lot state and charge cash. | 4, 7 |

---

## F-01 — Critical — published moisture helpers are dead code

- **Evidence:** `moistureDiscountCents` (`src/farmbench/engine/harvest.ts:101-126`) and `drydownMoisture` (`src/farmbench/engine/harvest.ts:56-77`) have zero callers in `src/`. The only imports are `tests/unit/engine/harvest.test.ts:5,8,14-16,27-28,54,56,61,64` and `tests/property/engine/harvest.test.ts:6-7,22,27,56,58,67-68`. Neither is re-exported by `src/farmbench/public/engine-production.ts:5-10`, `public/engine.ts` or `public/engine-markets.ts`. [[lat.md/crops#Yield and harvest]] states "Harvest grade and moisture come from … `drydownMoisture`, with `moistureDiscountCents` pricing wet grain" — describing dead code as the live mechanic.
- **Effect:** the persona's headline wet-grain price rule (2% per point above 15.5%) never executes. A 20%-moisture corn lot is instead priced by `GRADE_DISCOUNTS['high moisture'] = 0.12` (`engine/market-sale-paths.ts:22-37`), ~4.7% scale shrink (1.3–1.4%/point over a 15% gate) and a ~21¢/bu drying fee (`src/farmbench/catalog/data/grain-handling.json:14-17`). The agent cannot price the sale from the published helper and cannot call it through any tool.
- **Fix:** make one path authoritative. Delete both helpers plus their tests and rewrite [[lat.md/crops#Yield and harvest]] to name `estimateFieldHarvestMoisturePct` and the elevator/grade helpers as the live sources; or wire them into `settledLotPriceCents` / `estimateHarvestMoisture` with a seeded test proving the documented discount reaches cash without double-applying the grade haircut. Do not leave published helpers whose only callers are tests.

## F-02 — High — the documented wet-grain discount is not the one that moves money

- **Evidence:** `moistureDiscountCents` defaults to `standardMoisturePct = 15.5` (`harvest.ts:101-126`) and `harvestGrade` uses 15.5% (`harvest.ts:80-98`), but the live gates are catalog values: corn 15%, soybean 13%, wheat 13.5%, oats/barley 13%, and a 14% profile (`src/farmbench/catalog/data/grain-handling.json:14,36,58,80,102,124`). Live pricing uses `qualityAdjustedPriceCents` (`engine/market-sale-paths.ts:61-69`), `elevatorScaleShrink` (`engine/elevator.ts:204-243`) and `elevatorDryingFeeCents` (`engine/elevator.ts:162-201`) on `sell_spot` (`tools/registry/markets.ts:390-424`) and `settle_elevator` (`tools/registry/logistics.ts:688-715`). Mycotoxin suspicion downgrades the grade to `sample` (`markets.ts:428-436`, `logistics.ts:716-724`).
- **Effect:** an agent that trusts the docs under- or over-prices wet grain and can mis-rank buyers: the real wet penalty is the sum of grade, shrink, fee and possible downgrade, not a single 2%/point line. The ticket reports `gradeDiscountCents` informationally while the haircut is embedded in price (`logistics.ts:848-852,914-928,976`), inviting a double-count if the agent sums both.
- **Fix:** publish the actual formula in [[lat.md/marketing-channels#Elevator and freight]] with live source-symbol links, rename the reported field to `gradeDiscountInPriceCents`, and add a `get_wet_grain_quote` read tool that returns shrink bushels, drying fee, grade haircut and net price from the same helpers the sale tools call.

## F-03 — Medium-High — orientation has no moisture-to-money view or sale opportunity

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-187`) and its builder (`:672-706`) expose only soil water/temperature, GDD, trafficability and crop stage; the `Observation` type (`:444-470`) and alert assembly (`:885-960`) contain no moisture, shrink, drying, grade or lot id. `Observation.opportunities` comes from `visibleProfitOpportunities` (`:1215-1222`; `src/farmbench/engine/profit-opportunities.ts:20-70,270-300`), which lists `sell_direct`, `sell_forage`, `open_negotiation` etc. but no `sell_spot` or `settle_elevator`. Lot moisture/grade are only available after the fact via `get_inventory` (`tools/registry/observe.ts:333-357`) and catalog data is not joined by `get_market_offers` (`:1321-1371`).
- **Effect:** an agent can perceive soil moisture but not the economic wet-grain state, and the grain sale path is absent from the labelled opportunity surface. It must know undocumented tool names and catalog joins to enter the persona's loop at all.
- **Fix:** add a `grainSaleObservation` block to `Observation`/`buildObservation` with `lotId`, `moisturePct`, `grade`, drying gate, shrink rate, estimated paid bushels and fee, plus `enablingTool: 'settle_elevator'`; add `sell_spot`/`settle_elevator` to `visibleProfitOpportunities` gated on graded `bu` lots; extend `get_market_offers` with the grain-handling profile terms.

## F-04 — Medium — documented elevator helpers are re-exported but never invoked

- **Evidence:** `elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:246-256`), `selectElevatorBuyer` (`:514-528`) and `gradeDiscountTableCents`/`gradeDiscountCents` (`:259-267`) have no production callers; they appear only in public barrels (`src/farmbench/public/engine.ts:473,475,479,813`, `public/engine-markets.ts:32,34,38,40`) and tests. [[lat.md/marketing-channels#Elevator and freight]] names the first two as the settlement/buyer-selection path. The live ranking is `elevatorBuyerAlternatives` (`elevator.ts:435-511`) via `rankHaulDestinations` (`tools/registry/logistics.ts:161`), and live pricing is `sellSpotLot` (`engine/markets.ts:376-502`); the docs correctly label the table helper as legacy.
- **Effect:** three advertised helpers inflate the apparent API surface. An agent reconciling against `elevatorSettlementCents`'s `quantity × price − discount − drying` gets a different net than cash, because live settlement shrinks `paidQuantity` before multiplication and embeds grade in price.
- **Fix:** either remove the helpers from the docs and public barrels, or make them the actual implementations called by `sell_spot` and `rankHaulDestinations`, with a test asserting `sellSpotLot` cash equals the helper's result.

## F-05 — Medium — the no-double-charge drying credit is unpopulated

- **Evidence:** `settle_elevator` reads `lot.dryingFeePaidCents` (`src/farmbench/tools/registry/logistics.ts:680-687`) and subtracts it from the raw elevator fee (`:694-697`), with a comment claiming dried lots are credited (`:677-679`). Grep finds **no writer** of `dryingFeePaidCents` in `src/` or `tests/`. `dryGrainLot` returns a lot with only `quantity`, `moisturePct`, `valueCents` and `grade` changed (`src/farmbench/engine/drying.ts:242-248`), and `manage_storage` spreads that lot into state (`tools/registry/storage.ts:474-482,516-521`).
- **Effect:** an on-farm-dried lot sold while still above the elevator drying gate would pay both the on-farm charge (`storage.ts:496-526`) and the full elevator fee. The bug is currently latent because `dry_batch` targets `safe_storage_moisture_pct.max` (corn 15%), which equals the corn drying gate (`grain-handling.json:14,20`), and the scripted driver uses that default (`src/farmbench/runner/scripted.ts:596-597`). An agent overriding `targetMoisturePct` can trigger it.
- **Fix:** write `dryingFeePaidCents` in `dryGrainLot`/`manage_storage` and preserve it through moves and `aerateGrainLot`; add a test where a dried lot at 16% moisture (above a 15% gate) is charged the elevator fee exactly once.

## F-06 — Low — `inspect` validates as an untyped argument and can silently no-op

- **Evidence:** `inspect` is listed in `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:233`) and merged into every generated fallback schema via `COMMON_TOOL_ARG_KEYS` (`:251-262,375-383`), but it is absent from `BOOLEAN_TOOL_ARGS` (`:389-406`), so `toolArgSchema('inspect')` returns `{}` (`:555-570`). The handler only triggers on `input['inspect'] === true` (`src/farmbench/tools/registry/logistics.ts:832`). `settle_elevator` has no hand-written `inputSchema` (`:556-563`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a provider that serialises the argument as `"inspect": "true"` passes dispatch validation but produces no `inspectionDefect` line and no `INSPECTION_DEFECT` notice; the agent believes it requested an inspection and reconciles an incomplete ticket.
- **Fix:** add `inspect` to `BOOLEAN_TOOL_ARGS` in `input-schema-fallbacks.ts:389-406` and normalize in the handler (`=== true || === 'true'`); add a schema-validation test for both spellings.

## F-07 — Info — probe limitation: documented EIO did not reproduce; scripted driver crashed instead

- **Evidence:** two binaries were available (`node_modules/.bin/bun`, `/workspace/.tools/bun`; `bun` was not on PATH). `bun run farmbench run --seed 1` succeeded: 1460 steps, finalHash `5ac0406bd472f16e156b70ddb373aa1a54308dc63de1c16c935e78a3dc3188a0`, navCents 24091861. `bun run farmbench run --driver scripted_farm_year --seed 1` logged `run started` then failed with `Canonical JSON does not allow values of type undefined` on both binaries. The brief's `EIO reading ".../src/farmbench/core/rng.ts"` did **not** occur.
- **Effect:** no runtime observation of shrink, drying or ticket line items could be captured for seed 1, so no dry-vs-wet cash delta is claimed. Findings rest on source-verified caller chains plus the committed artifact. This is an environment/implementation limitation, not evidence that the mechanic is broken at runtime.
- **Fix:** diagnose the `undefined` value entering canonical JSON on the scripted path (likely an optional observation/ledger field), add a fixed-seed regression test that completes a `scripted_farm_year` run, and record both route outcomes in `docs/reference/scripted-year-baseline.json` once it runs.

## F-08 — Critical — no fixed seed is profitable and the validity doc contradicts the artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json:16-44` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, all `harvestedCropLots:1`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] explain that fixed costs/yield need external calibration and no floor is enforced. The same [[lat.md/validity-evidence#Baselines]] paragraph contains the stale claim "the shipped script is profitable on one of the three seeds", directly contradicting the JSON and the later sentence "unprofitable on all three seeds".
- **Effect:** even perfectly executed moisture strategy leaves terminal NAV ~$49k–$56k below opening, so the persona cannot change its score band; and an agent reading the validity doc could wrongly expect a profitable seed.
- **Fix:** delete the contradictory parenthetical from [[lat.md/validity-evidence#Baselines]]; after external fixed-cost/yield calibration, enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; add a wet-vs-dry counterfactual on seed 1 asserting the dried arm's NAV exceeds the wet arm by the fee-plus-shrink delta.

## F-09 — Info — verified working: shrink, drying, grade, standing and receivables settle real value

- **Evidence:** `elevatorScaleShrink` (`elevator.ts:204-243`) and `elevatorDryingFeeCents` (`:162-201`) are called by `sell_spot` (`tools/registry/markets.ts:390-424,518-538`), `settle_elevator` (`tools/registry/logistics.ts:688-715,856-867`) and forward delivery (`engine/marketing-contracts.ts:751-799`); `sellSpotLot` (`engine/markets.ts:376-502`) computes `grossRevenueCents = paidQuantity × price` (`:419`), subtracts the drying fee (`:423`), and posts `cash`/`receivables` debits, `crop_sales` and `storage` credits (`:445-484`). `buildSettlementTicket` (`elevator.ts:716-759`) mirrors those lines (`logistics.ts:917-928,967-1004`). `recordSaleReputation` (`engine/reputation.ts:154-161`, called at `logistics.ts:892` and `marketing-contracts.ts:918`) persists buyer standing; `settleDueCollections` (`marketing-contracts.ts:81-129`) collects deferred receivables; cash/receivables feed NAV (`engine/scoring.ts:346-370,419`). Caller prices are rejected (`markets.ts:185-193`; `logistics.ts:622-624,969`).
- **Effect:** the persona's core transmission — moisture terms reach cash, receivables, NAV and buyer reputation — is real and engine-controlled, not advisory or cosmetic.
- **Fix:** none required; preserve with a regression test that ties ticket net to posted cash and add the counterfactual of F-08.

## F-10 — Info — verified working: drying tools mutate lots and regrade them

- **Evidence:** `manage_storage action='dry_batch'` (`tools/registry/storage.ts:425-428,459-540`) calls `planDryerBatch` (`engine/drying.ts:330-368`) and `dryGrainLot` (`:220-254`), which calls `estimateDrying` (`:65-112`) and `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:798-807`) — note the regrade helper lives in `crop-quality.ts`, not `drying.ts` as the prompt says. The dispatcher writes the new lot, posts a `storage`/`cash` ledger entry and decrements cash (`storage.ts:496-526`). `aerateGrainLot` (`drying.ts:586-677`) is a second live regrade path. The scripted driver calls `dry_batch` before selling (`runner/scripted.ts:591-631`).
- **Effect:** the drying decision is a genuine pre-sale mutation with a grade effect that reaches price, and it has a committed production caller in the reference driver.
- **Fix:** none required for correctness; add a `get_drying_quote` read tool (Stage 4) so the agent can see the dry-vs-wet outcome before spending cash, and persist `dryingFeePaidCents` per F-05.

## Recommended fix order

1. **F-01, F-02** — decide whether the moisture-discount/drydown helpers are live or dead; rewire or delete them and correct [[lat.md/crops#Yield and harvest]] and [[lat.md/marketing-channels#Elevator and freight]] so an agent prices wet grain with the real shrink/drying/grade formula.
2. **F-03** — expose lot moisture, grade and an enabling grain-sale opportunity in `buildObservation`, plus a `get_wet_grain_quote` / `compare_sale_routes` read tool, so the dry-versus-wet decision is observable before cash moves.
3. **F-05, F-06** — make the drying-fee credit real and type the `inspect` argument, so the ticket an agent reconciles is the whole ticket.
4. **F-04** — remove or rewire the re-exported-but-uncalled elevator helpers so the published API matches the settlement path.
5. **F-07** — fix the scripted-driver canonical-JSON crash and capture a real seed-1 moisture settlement probe; publish ticket lines in the reference artifact.
6. **F-08** — reconcile the validity doc with the committed JSON, then address fixed-cost/yield calibration and the profitability floor with external data; verify a moisture-aware agent beats a naive seller on seed 1.
