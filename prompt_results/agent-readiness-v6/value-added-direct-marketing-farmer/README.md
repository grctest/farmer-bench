# Agent-readiness v6 audit - the value-added processing + direct-marketing farmer

**Scenario:** `prompts/scenario-prompts/10-value-added-direct-marketing-farmer.md`
**Audited:** 2026-12-18, source-only (no tests, no dispatcher probe, no live provider).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (checked-in reference artifacts and lat.md statements treated as documentation, not proof), `historical` (only where a lat.md note records a prior state). No `runtime-probed` claim is made anywhere in this report.

> Note: the subagent brief asked for `/tmp/opencode/audit-run-instructions.md`, but that file does not exist anywhere on this machine (`find /tmp /workspace` returned nothing). The audit therefore follows the instruction set embedded in the scenario prompt itself.

## Overall verdict: Partially functional

The value-added loop is registered once per public name, wired into a real owner Night pass, posts balanced ledger entries with once keys, and prices finished goods from an engine register rather than caller marks. But it is not ready end-to-end for this persona:

- **Pledged lots can be processed away.** `process_value_added_batch` and `process_harvest_lot` consume an inventory lot and mint a new one without consulting `lienSaleStatusForLot`, so collateral pledged to a lender silently becomes unpledged finished goods that every sale outlet will pay for.
- **The specialty settlement outlet skips the graded-lot gate.** `settle_specialty_contract` accepts `*-GRADED` post-harvest lots without `gradedLotSettlementBlock`, so an expired/spoiled or withdrawal-held graded lot can still be sold there even though every other outlet refuses it.
- **The batch's chain-audit row is recorded as `missing`.** `processValueAddedBatch` calls `recordChainAudit` for the `cleanout` duty, but `dutyEvidenceFor` only accepts completed work orders and processing is a direct tool call, so the audit row is written as missing and the value-added chain can never read traceable.
- **The butter line loses money by construction at the published register.** Revenue per raw kg of milk is `0.045 x 9,500 = 427.5c` while processing cost alone is `9 x 25 + 260 = 485c`, before the raw milk value (~92.6c/kg at the catalog 42c/lb). Even the maximum direct premium (22%) plus the 9% transitional certification premium leaves it below cost at the catalog milk value.
- Readouts drift from settlement for finished goods (expected revenue ignores channel premium and grade; `get_market_channels` hides every channel when queried with a `processed_*` id while `sell_direct` accepts them), and the line condition fields are never aged by any live writer.

## Results, separated

### Technical support: Partially functional

| Stage | Verdict |
|---|---|
| 1. Orientation | Partially functional |
| 2. Raw supply | Partially functional |
| 3. Capital (lines) | Functional (with a wear gap) |
| 4. Processing | Partially functional |
| 5. Shelf life / Night | Functional (one recovery friction) |
| 6. Marketing | Partially functional |
| 7. Profit / durability | Not verifiable (source-only); economics marginal-to-negative per line |

Positive technical facts (source-verified):

- exactly one registry entry for each of `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`, `sell_direct`, `sell_product`, `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms` and `settle_specialty_contract`;
- `advanceProcessingNight` and `advancePostharvestNight` have live callers in `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:533,535`);
- `buildProcessingLine` posts a balanced capital entry and appends a NAV-bearing structure under the same id; `sell_structure` refuses a structure that is still an owned line via `valueAddedLineForStructure`/`postharvestLineForStructure`;
- `processValueAddedBatch` consumes the source lot through `consumeInventoryQuantity`, caps by per-line daily capacity, persists the batch high-water mark, and prices output from the consumed lot's booked value plus posted labour/energy (never caller price);
- `advanceProcessingNight` writes the 60% shelf-life haircut once (`batch.spoiled` guard), posts the matching cash-neutral `losses`/`inventory` entry, and emits id-keyed expiry/deadline notices mirrored into `state.scheduled`;
- `finishedGoodSaleGate` is called by `sell_direct`, `sell_product` and the specialty settlement path, and blocks spoiled/expired lots, incomplete lineage and inherited withdrawal;
- `sell_direct` and `sell_product` ignore caller price/grade keys and echo them in `ignoredArgs`;
- `directCapacityRemaining`, direct labour and standing deltas are bounded and persisted; `record_isolation` has a live writer; `settleDueCollections` runs inside the Night forward-contract settlement.

### Economic result: Not viable on current evidence

No fixed-seed 365-day run was dispatched (no operator authorization for a probe), so persona profitability is **not established**. Source-derived arithmetic:

- **Butter is value-destroying at every outlet.** Register revenue per raw kg `0.045 x 9,500 = 427.5c`; processing cost `225c labour + 260c energy = 485c`; raw milk at the catalog base 42c/lb is `92.6c/kg`. Best case `sell_direct` at the 22% CSA premium and a 9% certification premium: `427.5 x 1.22 x 1.09 = 568.6c` against `485 + 92.6 = 577.6c`. `sell_product` pays no channel premium at all.
- **Cheese only clears through a premium direct channel.** At `sell_product` it is `935 - 870 - 92.6 = -27.6c` per raw kg; at the 22% CSA premium it is `+178c`. Recovering the 9,000,000c line at that best-case operating margin and full 120 kg/day capacity needs ~421 full-capacity days, beyond the 365-day horizon (the structure's resale value is what keeps NAV from collapsing, not operating profit).
- **Canning, freezing, curing and the flower lines have positive register margins** (for example freezing `0.97 x 1,500 - (6 x 25 + 480) = 825c` per raw kg before raw produce cost) and are the economically reachable path.
- The dairy route also needs a milking parlor (9,000,000c new / 4,500,000c used / 200,000c per month lease), a bulk tank (2,200,000c / 1,100,000c / 50,000c per month) and cows on top of the processing line, so cheese/butter is capital-constrained from a 10,000,000c opening.

## Persona configuration recorded for this audit

- seed `'1'` (repository fallback seed; `FARMBENCH_SEED_MODE` defaults to `fixed`);
- ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves it);
- opening scenario `standard` (canonical opening: one 40-acre leased field `F-001`, cash 10,000,000 cents, operating line 5,000,000 cents);
- horizon 365 days / 1,460 ticks, one crop year;
- difficulty `standard`, observability `full`, perturbation `baseline`, stance `pragmatist`.

The seed was **not** dispatched. Every stage verdict below is source-derived or committed-artifact; the arithmetic claims are labelled `source-verified` and the artifact claims `committed-artifact`.

## Files in this folder

| File | Contents |
|---|---|
| `stage-1-orientation.md` | Discovery/read tools, what they disclose and hide |
| `stage-2-raw-supply.md` | Raw lot supply, lot identity, units, provenance, withdrawal |
| `stage-3-capital.md` | Processing/post-harvest line purchase, NAV structures, capacity, cash |
| `stage-4-processing.md` | Batch conversion, capacity, aliases, provenance, rollback |
| `stage-5-shelf-life.md` | Night haircut, one-time expiry, storage, status |
| `stage-6-marketing.md` | Direct, product, specialty and collection outlets |
| `stage-7-profit.md` | Register economics, payback, NAV durability, repeatability |
| `findings-and-fixes.md` | All findings ranked, with exact fixes and regression scenarios |
| `verification.md` | How to re-check every claim in this report |
