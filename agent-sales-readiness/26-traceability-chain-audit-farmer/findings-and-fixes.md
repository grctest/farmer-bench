# Findings and fixes — traceability-chain-audit farmer

Severity-ranked findings from a source-verified audit of the traceability/chain-audit sales lens. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, work-order/sale settlement, buyer standing and the simulation tick systems were checked. The intended fixed-seed `--seed 1` dispatcher probe could not complete (observed canonical-JSON crash; brief anticipates `EIO` on `src/farmbench/core/rng.ts`); no live model provider was used, and no probe result was invented. Profit evidence rests on the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Chain-audit records are cosmetic: `chainAuditReport`'s only reader is the `get_chain_audit` read tool; no sale, residue, price or NAV consumer. | 2–4, 7–8 |
| F-02 | **Critical** | `recordChainAudit` is not exposed as a tool; no crop/grain/value-added caller, so those lifecycle duties stay `missing` forever. | 2, 7 |
| F-03 | **High** | `finishedGoodSaleBlock` is dead code; processed goods bypass residue and traceability gates despite `residueTestRequired('processed_*')`. | 3, 5 |
| F-04 | **High** | The lineage fields `traceabilityComplete` accepts cannot be set by any agent tool; most sale lots are untraceable by construction. | 2, 3, 5, 7 |
| F-05 | **High** | Grain sale paths (`sell_spot`, `settle_elevator`, specialty contracts) never consult chain audits or traceability. | 3, 5, 8 |
| F-06 | Medium-High | No observation of lot lineage/custody gaps/audit status; no lot-provenance read tool; `get_chain_audit` not surfaced as an opportunity. | 1, 4 |
| F-07 | Medium-High | A complete chain never improves the successful price, NAV or receivables; only rejection avoidance exists. | 3, 6, 8 |
| F-08 | Medium | Residue test uses `lots[0]` and keys RNG by lot id, so the prescribed traced-vs-untraced seed comparison is not a clean counterfactual. | 5, 6 |
| F-09 | Medium | Buyer-standing write on rejection and the reputation write on success use different counterparties/stores. | 6, 8 |
| F-10 | Info (works) | Caller-price rejection, real residue-rejection effects, durable chain records, balanced cash settlement, profitable crop-only artifact. | 3, 5, 6, 8 |
| F-11 | Info (probe) | Fixed-seed runtime probe unavailable: canonical-JSON crash; brief anticipates EIO. No traced-vs-untraced cash delta observed. | 6, 8 |

---

## F-01 — Critical — chain-audit records are cosmetic at sale

- **Evidence:** `recordChainAudit` (`src/farmbench/engine/chain-audit.ts:85-115`) writes durable `state.chainAudit.records`; `chainAuditReport` (`:33-82`) is the only reader of that array. Its sole production caller is the `get_chain_audit` read handler (`src/farmbench/tools/registry/foundation.ts:9,103-107,582-583`). Caller traces across `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `tools/registry/markets.ts`, `engine/market-sale-paths.ts`, `engine/scoring.ts` and `engine/food-safety.ts` find no `chainAudit` read. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- **Effect:** A complete custody chain cannot reduce rejection or improve cash, price, receivables, NAV or buyer standing. The persona's whole edge is inert even when records exist.
- **Fix:** Pass an audit-derived completeness factor from `chainAuditReport` into `residueTestOutcome`'s `traceable` argument at `src/farmbench/tools/livestock/registry-livestock-sales.ts:270-281`, and into `settledLotPrice`'s `counterpartyScore` (`src/farmbench/engine/market-sale-paths.ts:123-135`) for all sale channels; assert a price/rejection delta in a seeded test.

## F-02 — Critical — no exposed chain-audit record tool; crop/value-added duties never recorded

- **Evidence:** No `record_chain_audit` tool exists in `src/farmbench/tools/**` (grep for `record_chain_audit`/`chainId`). The only writers are seven internal `manage_livestock` follow-ups (`src/farmbench/tools/livestock/registry-livestock-followups.ts:92,266,331,591,644,705,760`) and one `manage_bees` harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:253-281`). `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:99-158,359-402,404-411`) defines `crop-season` and `value-added` duties with no writer; `chainAuditReport` therefore reports them `missing` permanently.
- **Effect:** The agent cannot create or repair custody records for a crop/grain lot through the public surface, and the audit tool always shows red rows it cannot close.
- **Fix:** Register a `record_chain_audit` tool validated against `allDuties()` (`lifecycle-chains.ts:417-421`), and add `recordChainAudit` calls to crop harvest/storage and value-added processing settlement; return the affected `lotId`.

## F-03 — High — processed-good traceability/withdrawal gate is dead code

- **Evidence:** `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:207-216`) has zero production callers — only `tests/unit/engine/v3-finance-wiring.test.ts:47,270-277`. `residueTestRequired` returns true for `processed_*` (`:41-43`), but `residueTestOutcome` is called only at `src/farmbench/tools/livestock/registry-livestock-sales.ts:270`, which finished goods never reach: `sell_product` branches to `sellFinishedGoodLot` first (`src/farmbench/tools/registry/markets.ts:95-151,1048-1077`), which calls `sellSpotLot` with no traceability/residue check. `matchingWithdrawalActive` is checked at processing time only (`src/farmbench/engine/value-added-processing.ts:363-367`).
- **Effect:** A `processed_*` finished good can be sold at full price with no origin and no residue test, even though the documented `value-added` chain promises foreign-matter risk and withdrawal blocking (`lifecycle-chains.ts:381-393`).
- **Fix:** Route `sellFinishedGoodLot` through `finishedGoodSaleBlock` and `residueTestOutcome`; treat `processedFromLotId` as valid origin in `traceabilityComplete` (`food-safety.ts:179-198`); delete or wire the dead helper so one gate is live.

## F-04 — High — the lineage predicate reads fields no agent tool can write

- **Evidence:** `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:179-198`) accepts `seedLotId`/`seedLot`/`harvestReport`/`origin` only. Across `src/farmbench/tools/**` there is exactly one `origin:` write — `collectLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:834`). Cull/processing lots have none (`src/farmbench/tools/registry/animal-care.ts:955-961`), honey lots have none (`registry-apiary-harvest.ts:259-266`), and processed lots write `processedFromLotId` (`src/farmbench/engine/value-added-processing.ts:459-467`), which the predicate ignores. No tool writes `seedLotId`/`harvestReport` onto an existing lot.
- **Effect:** The lots the persona actually sells (meat, honey, processed goods) are untraceable by construction and carry the 20% foreign-matter risk (`food-safety.ts:92,119-122`) with no in-game remedy.
- **Fix:** Add an `attach_lot_origin` tool that writes `origin`/`seedLotId`; extend `traceabilityComplete` to accept `processedFromLotId`; make `recordChainAudit` stamp lineage on the named lot. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]

## F-05 — High — grain sales never consult traceability

- **Evidence:** Searching `src/farmbench/engine/markets.ts`, `market-system.ts`, `market-sale-paths.ts`, `elevator.ts` and `src/farmbench/tools/registry/markets.ts` for `traceab|residue|chainAudit` yields no matches. `sell_spot` settles a graded lot through `sellSpotLot` (`markets.ts:185-193`), elevator settlement uses `settledLotPrice` (`src/farmbench/tools/registry/logistics.ts:756-763`), and `harvestToInventory` attaches an optional `harvestReport` (`src/farmbench/engine/harvest.ts:333-378`) that no sale reads. Caller prices are rejected (`markets.ts:185-193`).
- **Effect:** A perfectly traced grain lot and an untraced one settle identically; field-to-lot lineage has zero sale effect even though `crops.md` describes harvest lots as the product of the chain. [[lat.md/crops#Crops and soil#Yield and harvest]]
- **Fix:** Pass lot origin/audit completeness into `sellSpotLot` and `settle_elevator` pricing (e.g. via `counterpartyScore` at `market-sale-paths.ts:123-135`) and expose it in the sale receipt.

## F-06 — Medium-High — orientation cannot see lineage, custody gaps or audit status

- **Evidence:** The `Observation` interface (`src/farmbench/engine/observe.ts:444-520`) has no chain/traceability field; `buildObservation` (`:667-699`) never reads `state.chainAudit`; the alert assembly (`:935-969`) has ~30 domain sources, none chain-audit. `standingDutyAlerts` is a workforce roster helper (`src/farmbench/engine/workforce.ts:329-350`). No `get_lot_provenance` tool exists; `get_chain_audit` has no fallback-schema entry (`input-schema-fallbacks.ts:376-382`) and is not offered as an opportunity (`observe.ts:1215`). [[lat.md/tools#Agent tools#Observations]]
- **Effect:** A tool-only agent is never prompted to check custody before selling and cannot discover a gap from the observation.
- **Fix:** Add `chainAuditSummary`, `untracedLotIds` and `custodyGaps` to `Observation`, a `chainAuditAlerts()` source with `enablingTool`, and a `get_lot_provenance` read tool registered as an opportunity.

## F-07 — Medium-High — success price and NAV ignore traceability

- **Evidence:** `productQualityMultiplier` is grade/honey/shell-based only (`src/farmbench/tools/livestock/registry-livestock-sales.ts:224-254`); `revenueCents` uses catalog price × that multiplier (`:643-695`). `settledLotPrice` prices grade, settled-value factor/index and counterparty score (`src/farmbench/engine/market-sale-paths.ts:110-189`), none audit-derived. `scoring.ts` has no traceability bucket (`scoring.ts:93,394-405,463-484,596`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- **Effect:** Even after avoiding rejection, a traced lot earns exactly the same cash and NAV as an untraced lot; "complete chain improves realized cash" is false on the success path.
- **Fix:** Add an engine-derived traceability credit to `settledLotPrice` fed by audit completeness and carry it into a named NAV bucket in `scoreFarmRun`.

## F-08 — Medium — residue test and RNG make the seed comparison non-clean

- **Evidence:** `sellLivestockProduct` tests `lots[0]` (`registry-livestock-sales.ts:269`) and keys the residue/foreign-matter draws on `productId:lotId` (`src/farmbench/engine/food-safety.ts:123-146`), while `lotQualityMultiplier` aggregates all matching lots (`registry-livestock-sales.ts:231-245`). No driver holds the lot id constant while varying only the origin flag.
- **Effect:** The prescribed `--seed 1` traced-vs-untraced comparison would compare two different RNG draws; a cash difference could be due to the draw rather than lineage.
- **Fix:** Test the specific lots consumed by the sale quantity and add a probe that fixes `productId`, `lotId`, `clock` and withdrawal while toggling only the origin field; publish the result in the reference artifact.

## F-09 — Medium — buyer standing is split across two stores

- **Evidence:** Residue rejection writes `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer'] - 10` (`registry-livestock-sales.ts:282-347`), while a successful sale calls `recordSaleReputation(state, 'processor', revenueCents)` (`src/farmbench/engine/reputation.ts:154-161`). Elevator pricing reads `getReputationScore(state, dest)` (`src/farmbench/tools/registry/logistics.ts:627,761`), a different source; direct channels read `counterpartyStanding[buyer]` (`src/farmbench/tools/registry/market-channels.ts:109-152`).
- **Effect:** A traceability-driven rejection may not degrade the standing used by the next sale, so the standing-recovery half of the loop is unverified.
- **Fix:** Unify on one standing store keyed by buyer id and have `settledLotPrice` consume it for every channel.

## F-10 — Info (verified working, no fix required)

- **Evidence:** Caller-price rejection is enforced: `PRODUCT_PRICE_ARGS → INVALID_SALE` (`registry-livestock-sales.ts:100-110,156-168`), `sell_spot priceCents → INVALID_SALE` (`src/farmbench/tools/registry/markets.ts:185-193`), finished-good price keys in `ignoredArgs` (`:1063-1075`), specialty caller marks ignored (`markets-specialty.ts:735-777`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- **Effect (verified working):** Livestock lineage does change foreign-matter risk in the one live path (`food-safety.ts:92,119-122`; `registry-livestock-sales.ts:270-281`), and rejection posts a real fine, violation and standing hit (`:282-347`). `recordChainAudit` appends durable, invariant-checked rows (`chain-audit.ts:85-115`; `invariants-advanced-systems.ts:224,1003-1009`) that `get_chain_audit` reads back (`foundation.ts:582-583`). Cash/ledger settlement and grade multipliers are balanced and real (`registry-livestock-sales.ts:643-685`); the committed reference year is completed and profitable on seed 1 (`docs/reference/scripted-year-baseline.json:14-24`), though it is crop-only. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** None required for these mechanics; preserve them when implementing F-01–F-09.

## F-11 — Info (probe limitation)

- **Evidence:** One fixed-seed attempt — `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` — printed `run started` (`{"message":"run started","tool":"scripted_farm_year"}`) then `Canonical JSON does not allow values of type undefined` and exited 1. The shared brief anticipates `EIO reading ".../src/farmbench/core/rng.ts"` and intermittent `Input/output error` on the 9p mount. No live model provider was invoked.
- **Effect:** No observed traced-vs-untraced rejection, cash, receivable, NAV or standing delta; runtime unreproducibility lowers confidence in any realized-value claim. This is a Low-impact evidence gap, not a fabricated result. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** Fix the canonicalization failure (identify the `undefined` field at run start), retry the seed-1 probe and publish observed values; if EIO recurs, rerun on a non-9p filesystem.

## Recommended fix order

1. **F-01, F-02** — make chain-audit records actually price sales and expose a `record_chain_audit` tool; without these the loop cannot function.
2. **F-04, F-03** — make origin fields writable and wire the processed-good traceability/withdrawal gate so chain completeness and lineage mean the same thing.
3. **F-05, F-07** — carry lineage into grain/elevator settlement, successful price and NAV so the edge reaches cash and the score, not just rejection avoidance.
4. **F-06, F-08** — expose custody gaps and provenance in the observation, and build a clean fixed-seed traced-vs-untraced probe with stable lot ids.
5. **F-09, F-11** — reconcile the two buyer-standing stores, then repair the canonicalization/EIO blocker and regenerate the reference artifact with traceability evidence.
