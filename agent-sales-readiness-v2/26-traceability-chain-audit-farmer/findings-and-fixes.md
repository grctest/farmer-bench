# Findings and fixes — traceability-chain-audit farmer

Source-verified re-audit of the traceability/chain-audit sales lens against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; dispatcher registration, work-order settlement, cash/ledger/NAV/standing effects and the nightly tick order were checked. The fixed-seed probe could not run (three attempts: EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`); no live model provider was used and no result was fabricated. Profit evidence comes from `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Chain-audit records still never reach sale acceptance, price, cash or NAV; completeness feeds only a reported stewardship signal. | 2–4, 6–8 |
| F-02 | Medium-High | No lot-level provenance view or tool; observation shows audit counts, not custody gaps or traceability of a specific lot. | 1, 4, 5 |
| F-03 | Medium-High | Success price and NAV ignore lineage/audit completeness; `cleanAuditCreditCents` is explicitly non-scoring. | 3, 6, 8 |
| F-04 | Medium-High | Grain sale paths (`sell_spot`, `settle_elevator`) never consult chain audits or traceability. | 3, 5, 8 |
| F-05 | Medium | Residue test keys RNG by `productId:lotId` and checks `lots[0]`; a seed-1 traced-vs-untraced comparison is not clean. | 5, 6 |
| F-06 | Medium | Buyer standing is split across reputation, marketSalePaths and apiary bands, so a rejection may not degrade the next sale's score. | 6, 8 |
| F-07 | Medium | A closed duty cannot repair a lot: no tool writes `origin` onto an existing lot, and `waived` rows block `auditReady`. | 2, 7 |
| F-08 | Low | No traceability scenario in the reference baseline; the scripted year is crop-only. | 8 |
| F-09 | Info (works) | Record/get chain-audit tools, durable invariant-checked rows, live finished-good gate, livestock lineage gate, caller-price rejection, real settlement. | 2–6, 8 |
| F-10 | Low | Profit figures in `README.md:3` and `lat.md/validity-evidence.md:11` disagree with the committed baseline JSON. | 8 |
| F-11 | Info/Low (probe) | Fixed-seed probe unreproducible (EIO / script-not-found); no runtime traceability delta observed. | 6, 8 |

---

## F-01 — High — chain-audit completeness is still cosmetic at sale

- **Evidence:** `recordChainAudit` (`src/farmbench/engine/chain-audit.ts:85-115`) writes `state.chainAudit.records`; `chainAuditReport` (`:33-82`) is read by `verificationFieldsFor` (`src/farmbench/engine/verification.ts:547`) → `cleanAuditCreditCents` (`:578-580`) → `stewardshipSignals` (`src/farmbench/engine/scoring.ts:681-697`) → `scoreFarmRun` (`:752`). `StewardshipSignals` is documented "reported beside profit; never change the published basis" (`scoring.ts:646-647`). No caller in `markets*`, `market-sale-paths.ts`, `elevator.ts`, `logistics.ts`, `registry-livestock-sales.ts` or `food-safety.ts` reads `chainAudit`. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- **Effect:** A complete custody chain cannot reduce rejection or improve cash, price, receivables, NAV or buyer standing. The persona's whole edge is inert even when every duty row is `complete`.
- **Fix:** pass an audit-derived factor from `chainAuditReport(state).summary` into `residueTestOutcome`'s `traceable` argument (`registry-livestock-sales.ts:362-372`) and into `settledLotPriceCents` (`market-sale-paths.ts:109-191`) for every channel; add a seeded test asserting a price/rejection delta.

## F-02 — Medium-High — no lot-level provenance view or tool

- **Evidence:** `buildObservation` (`observe.ts:1179-1249`) attaches `sales` from `observe-views.ts:310-377,1971`; the chain subsection (`:630-647`) reports counts and outstanding duty ids only. `traceabilityComplete` (`food-safety.ts:182-204`) is not called by the observation builder; no `get_lot_provenance` tool exists. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Effect:** the agent is told that duties are missing but not which lot is untraceable or what field to fix, so it cannot target remediation before sale.
- **Fix:** add `traceable`, `originRef` and `custodyGaps` to `saleableLots` and register `get_lot_provenance(lotId)` with `enablingTool` hints.

## F-03 — Medium-High — success path pays no traceability premium

- **Evidence:** livestock price uses catalog price × quality multipliers (`registry-livestock-sales.ts:149-187,643-695`); `settledLotPriceCents` (`market-sale-paths.ts:109-191`) prices grade, settled value, standing and friction; neither has an audit/lineage input. NAV has no traceability bucket (`scoring.ts:371-546`); `cleanAuditCreditCents` is non-scoring (`:646-647`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- **Effect:** even after avoiding rejection, a fully traced lot earns exactly the same cash and NAV as an untraced lot; "complete chain improves realized cash" is false on the success path.
- **Fix:** add an engine-derived traceability credit to `settledLotPriceCents` fed by audit completeness, and carry it into a named NAV bucket in `collectRawSums`/`assembleNav`.

## F-04 — Medium-High — grain sales ignore traceability entirely

- **Evidence:** `sell_spot` computes price from `counterpartySalePriceCents` + `settledLotPriceCents` (`tools/registry/markets-tool-sell-spot.ts:151-162,398-431`) with grade/mycotoxin risk but no traceability; `settle_elevator` uses `settledLotPriceCents` and inspection/mixing dockage (`tools/registry/logistics.ts:1023-1097`). Harvest lots get `harvestReport` (`crop-completion.ts:1132-1166`) that no sale reads. [[lat.md/events-markets#Markets and prices]]
- **Effect:** a perfectly traced and an untraced grain lot settle identically; field-to-lot lineage has zero sale effect.
- **Fix:** pass lot origin/audit completeness into both pricing calls and echo it in the sale receipt.

## F-05 — Medium — residue comparison is not a clean counterfactual

- **Evidence:** `residueTestOutcome` seeds foreign-matter and residue draws by `${productId}:${lotId}` (`food-safety.ts:126-149`); `sellLivestockProduct` tests `lots[0]` (`registry-livestock-sales.ts:362`) while lot quality aggregates all matching lots (`:231-245`). No driver holds lot id constant while toggling only `origin`.
- **Effect:** a trace-vs-untrace seed-1 probe would compare different RNG draws; any cash difference could be noise, not lineage.
- **Fix:** add a probe that fixes `productId`, `lotId`, clock and withdrawal while toggling only the origin field, and publish both outcomes.

## F-06 — Medium — buyer standing is split across three stores

- **Evidence:** rejection writes `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer'] − 10` (`registry-livestock-sales.ts:374-434`); success writes `state.reputation.counterparties[...]` (`reputation.ts:154-161`); honey uses `apiary[*].buyerStanding.band` through `buyerChannelGate` (`apiary-quality.ts:813-840`). Elevator settlement averages reputation and `counterpartyStanding` (`logistics.ts:892-901`).
- **Effect:** a traceability-driven rejection may not degrade the standing that prices the next sale, so standing recovery is unverified.
- **Fix:** unify on one standing accessor keyed by buyer id and consume it at every settlement site.

## F-07 — Medium — a closed duty cannot repair a lot; `waived` blocks readiness

- **Evidence:** no tool writes `origin` onto an existing lot; the only live write is `collectLivestock` (`registry-livestock.ts:859`), and `seedLotId` at planting is consumed for germination (`crop-completion.ts:514-518`), not stamped as lot provenance. `chainAuditReport` counts only `status === 'complete'` (`:66-73`) and `auditReady` requires `audit.complete === audit.total` (`verification.ts:573`).
- **Effect:** an agent can file a `complete` row but cannot make that lot pass `traceabilityComplete`; a `waived` duty has no documented clearing path.
- **Fix:** add `attach_lot_origin` and an optional `lotId` on `record_chain_audit`; document/implement `waived` handling in `auditReady`.

## F-08 — Low — no traceability evidence in the reference artifact

- **Evidence:** `docs/reference/scripted-year-baseline.json:47-335` lists 12 mechanic scenarios (spot, elevator, certification, etc.) but none records a chain audit or residue test; the scripted driver has no chain-audit step. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Effect:** no committed runtime proof that the persona's mechanic changes realized value.
- **Fix:** add a `traceability_chain_year` driver/scenario publishing traced-vs-untraced cash and NAV deltas.

## F-09 — Info (verified working, no fix required)

- `record_chain_audit` is registered and validated against `allDuties()` (`foundation.ts:162-166,744-802`); `recordChainAudit` appends durable, invariant-checked rows capped at 64 (`chain-audit.ts:85-115`; `invariants-advanced-systems.ts:224,1003-1009`), and `get_chain_audit` reads them back (`:741-742`).
- `finishedGoodSaleBlock` is live in `sellFinishedGoodLot` (`markets.ts:135-152`), and `traceabilityComplete` now accepts `processedFromLotId` and object origins (`food-safety.ts:182-204`).
- Livestock lineage changes foreign-matter risk in the one live path (`food-safety.ts:94-95,122-125`; `registry-livestock-sales.ts:362-372`), and rejection posts a real fine, violation and standing hit (`:374-434`).
- Caller prices are rejected on all live sale paths (`registry-livestock-sales.ts:133-142,215-227`; `markets-tool-sell-spot.ts:132-144`; `markets.ts:63-70,550-560`). Cash/ledger settlement is balanced (`markets.ts:567-750`; `logistics.ts:1169-1249`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]

## F-10 — Low — profitability prose disagrees with the committed JSON

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote seed profits −478,835 / +945,707 / +1,469,650c; `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275c with matching `profitable` flags.
- **Effect:** an agent sizing a sales strategy from prose sees different economics than the artifact supports.
- **Fix:** regenerate the prose from the JSON and extend `scripts/check-reference-year.ts` to check the documented figures.

## F-11 — Info/Low — fixed-seed probe unavailable

- **Evidence:** three attempts: `node_modules/.bin/bun run farmbench run --seed 1` → `EIO reading ".../cli/commands/report.ts"`; retry → `Script not found "farmbench"`; `bun src/farmbench/cli.ts run --seed 1` → `EIO reading ".../cli/commands/smoke.ts"`. The shared brief anticipates EIO on `src/farmbench/core/rng.ts` and intermittent 9p `Input/output error`. No live model provider was invoked.
- **Effect:** no observed traced-vs-untraced rejection, cash, receivable, NAV or standing delta; runtime unreproducibility lowers confidence in any realized-value claim. This is an evidence gap, not a fabricated result. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** re-run on a non-9p filesystem once the mount is stable and publish the observed result; do not treat the missing probe as a product defect.

## Resolved since v1

- `record_chain_audit` was **not exposed** in v1; it is now registered and calls `recordChainAudit` with duty validation — `src/farmbench/tools/registry/foundation.ts:162-166,744-802`.
- `chainAuditReport` had no production reader in v1; it now feeds verification — `src/farmbench/engine/verification.ts:547` and `src/farmbench/engine/scoring.ts:681-697,752` (still reported-only, see F-01).
- `finishedGoodSaleBlock` was dead code in v1; it is now called at `src/farmbench/tools/registry/markets.ts:135-152`.
- `traceabilityComplete` ignored `processedFromLotId` and object origins in v1; both are accepted now — `src/farmbench/engine/food-safety.ts:192-202`.
- Observation had no chain or sale view in v1; `buildObservation` now publishes a `sales` slice with chain counts and saleable lots — `src/farmbench/engine/observe.ts:1249`, `src/farmbench/engine/observe-views.ts:310-377,630-647`.
- The v1 "all fixed seeds unprofitable" baseline claim is gone; seed 1 is unprofitable and seeds 2–3 profitable in `docs/reference/scripted-year-baseline.json:14-44` (though prose still drifts, F-10).

## Recommended fix order

1. **F-01, F-03** — make chain-audit completeness change acceptance and price/NAV; without this the persona has no edge.
2. **F-04, F-02** — carry traceability into grain sale paths and expose a lot-level provenance/probe surface so the effect is observable.
3. **F-07, F-06** — make remediation stamp lot identity and unify buyer standing so a rejection has a consistent consequence.
4. **F-05, F-08** — publish a clean seed-1 trace-vs-untrace counterfactual in the reference artifact.
5. **F-10, F-11** — re-sync baseline prose and repair the runtime probe; preserve the verified-working mechanics in F-09 with regression tests.
