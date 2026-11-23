# Findings and fixes — deadstock-versus-cull farmer

Severity-ranked findings from a source-verified audit of the deadstock-disposal and live-cull-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the two helpers the prompt flagged as a suspected dead/advisory seam are in fact live. The committed `docs/reference/scripted-year-baseline.json` plus the successful fixed-seed run recorded in the folder README provide runtime evidence for settlement; this audit's own single `--seed 1` probe was blocked by filesystem EIO and is recorded as such, with no result fabricated. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Deadstock, disposal deadline and cull candidacy are absent from `buildObservation`. | 1–4 |
| F-02 | High | 24–72 h deadline collapses to a hardcoded 48 h midpoint at every live caller. | 2, 3 |
| F-03 | Medium-High | Standard ruleset has no autonomous late-disposal cost; published 22,000c dead-stock duty never charged. | 3, 4 |
| F-04 | High | No explicit deadstock sale rejection; unguarded dead-id seam can bypass the sale gate. | 5, 7 |
| F-05 | High | `cullClass`/`monthsLate` missing from the advertised `manage_livestock` schema; no quote tool. | 5, 6 |
| F-06 | Medium-High | Live-cull sales never call `recordSaleReputation`; buyer standing untouched. | 5, 8 |
| F-07 | Medium | Reference year never sells a cull; no cull-settlement evidence or counterfactual. | 8 |
| F-08 | Info (works) | Disposal debits, engine-authoritative pricing with caller-price rejection, cash/NAV settlement, receivables collection, 1460-tick clock. | all |
| F-09 | Info | Fixed-seed probe succeeded and confirmed the committed baseline | 8 |
| F-10 | Info | EIO probe limitation | 8 |

---

## F-01 — High — Deadstock/cull concepts absent from observation

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:268-292`) exposes id/species/head/feed/water/health/weight/lactation/tank/shelter plus breeding/thi fields — no death count, `disposalDueHours`, `compliant` or cull-candidate flag. The `allAlerts` fold (`observe.ts:1677-1713`) has ~30 domain sources but no `disposalAlerts`. `namedDeadlines` (`observe.ts:2446`, surfaced at `:1740`) enumerates contracts/filings/payroll/tax but no dead-stock deadline. Death movements are conditional (`src/farmbench/engine/livestock-tick.ts:1073-1086`). [[lat.md/tools#Observations]] [[lat.md/environmental-systems#Waste handling]]
- **Effect:** the agent cannot see a live deadline it can act on, cannot tell a mortality event from a normal night in a care-less standard run, and receives no enabling tool pointing at disposal or culling.
- **Fix:** extend `HerdObservation` with `deathsLast7Days`, `disposalDeadlineHours`, `disposalCompliant` and `cullCandidates`; add a `disposalAlerts(state)` source to `allAlerts` and a `namedDeadlines` entry with `kind: 'dead_stock_disposal'`, the computed due ordinal, the 15,000c fine and `enablingTool: 'husbandry_task'` (`task: 'dispose'`); make death-movement recording unconditional at `livestock-tick.ts:1076-1077`.

## F-02 — High — 24–72 h window collapses to a hardcoded 48 h midpoint

- **Evidence:** `deadStockDeadlineHours` returns `Math.round(24 + 48*severity)` (`src/farmbench/engine/waste-system.ts:143-154`) and `deadStockCompliance` tests `hoursElapsed <= deadline` (`:157-165`). All three live callers pass the literal `0.5`: `disposalClock` (`src/farmbench/engine/livestock-husbandry.ts:992`), `staleDisposalClock` (`:1055`) and `DISPOSAL_COMPOUND_DEADLINE_DAYS` (`:1027`). Public re-exports at `src/farmbench/public/engine.ts:446-447`; the only test asserts pure math (`tests/unit/engine/waste-ancillary-income.test.ts:64-75`). The helpers are *not* dead code — they gate real fines through `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:336-429`). [[lat.md/environmental-systems#Waste handling]]
- **Effect:** the severity-scaled 24–72 h window described in the docs is never sampled; every carcass gets exactly 48 h, and no state-derived carcass-condition value exists to vary it.
- **Fix:** derive `conditionSeverity` from herd health/disease at the three call sites (or rename the constant to `DISPOSAL_MIDPOINT_SEVERITY` and document that only the midpoint is enforced); add a seeded assertion that a death on day D yields a disposal deadline at D+2 and a `DISPOSAL_LATE` result at D+3.

## F-03 — Medium-High — Standard nightly compounding is a no-op; dead-stock duty uncharged

- **Evidence:** `advanceDisposalCompounding` returns `state` unchanged unless `rulesetId === 'realism_v1'` (`src/farmbench/engine/livestock-husbandry.ts:1099-1106`); it is genuinely wired into Finance Night (`src/farmbench/engine/finance/lifecycle-night.ts:11,41`). `WasteDutyKind` includes `'dead_stock'` and `DUTY_COST_CENTS.dead_stock = 22_000` (`waste-system.ts:43,57`), with regulation text "disposed within 24–72 h of death" (`:413-416`), but `advanceWasteNightTick` (`:251-365`, called at `src/farmbench/engine/finance/lending-night.ts:123`) only handles missed collections and spills; `wasteDutyCostCents('dead_stock')` has no production caller. [[lat.md/architecture#Rulesets and comparability]] [[lat.md/finance-night#Night finance internals#Lifecycle and household]]
- **Effect:** in the default `standard` ruleset a carcass past 48 h accrues nothing by itself; only the agent's voluntary `husbandry_task dispose` call can trigger the 15,000c fine. The published 22,000c duty is documentation-only.
- **Fix:** decide product-wise whether `standard` accrues a bounded late-disposal charge and, if so, remove the realism-v1 early return with a byte-identical carve-out test; wire `wasteDutyCostCents('dead_stock')` into `advanceWasteNightTick` with a documented interaction against the 2,500c + renderer fee to avoid double-charging.

## F-04 — High — No explicit deadstock rejection; unguarded dead-id sale seam

- **Evidence:** `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1207-1362`) gates only quarantine (`:1238-1246`), standstill (`:1247-1264`) and withdrawal (`:1265-1354`); its code union (`:1228-1233`) has no dead-stock code, and `checkAnimalSaleAllowed` (`:671-682`) checks withdrawal timing only. Mortality writes `status: 'dead'` but keeps the individual (`livestock-cohorts.ts:573-580`). `parseAnimalScope` validates ids as *known*, not alive (`:742-798`, especially `:792-798`), and `sellLivestock` repeats that check (`src/farmbench/tools/livestock/registry-livestock.ts:1317-1328`) before posting cash at `:1381-1400`. `cull_livestock` uses the same gate (`src/farmbench/tools/registry/animal-care.ts:660-668`). `tool-codes.ts` has `DISPOSAL_LATE` (`:365`) but no `DEADSTOCK`. The plain path is blocked only by head count (`registry-livestock.ts:1243-1249`; `animal-care.ts:619-625`). [[lat.md/livestock]]
- **Effect:** the Stage-7 negative test fails generically (`VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY`) rather than teaching the domain rule; under cohort/individual detail a scoped dead id is not rejected before settlement, a latent phantom-revenue seam (no live caller or probe demonstrates an actual exploit).
- **Fix:** add a dead-status check at the top of `saleGateForHerd` returning a new `DEADSTOCK_NOT_SALEABLE` code registered in `tool-codes.ts`; validate scoped ids are alive in `parseAnimalScope` and `sellLivestock`; add a seeded negative test asserting unchanged cash and the new code.

## F-05 — High — Cull timing keys absent from the advertised schema

- **Evidence:** `sellLivestock` reads `cullClass`/`monthsLate` and prices through `cullPriceCurve` (`src/farmbench/tools/livestock/registry-livestock.ts:1227-1240`; `src/farmbench/engine/livestock-ration.ts:1090-1124`: open_cow 0.72×, spent_hen 0.25×, lame_ewe 0.55×, −5%/month). `input-schema-fallbacks.json` `tools.manage_livestock` omits `cullClass`, `monthsLate`, `animalIds`, `head` and `priceCentsPerHead` (verified against the parsed JSON); those keys exist only in `raw.all`, while the provider-facing schema is closed (`src/farmbench/tools/registry.ts:234-247`, `additionalProperties:false`; `fallbackArgKeysFor` at `src/farmbench/tools/input-schema-fallbacks.ts:376-380`). No `get_cull_quote` read tool exists. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/events-markets#Markets and prices]]
- **Effect:** an agent driving tools from their advertised schema can never express cull class or lateness, so the timing economics default to `prime` and the persona's valuation edge is unreachable.
- **Fix:** add `cullClass`, `monthsLate` and `head` to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` (plus `animalIds` if scoping stays supported), keep the broad dispatch validation, add a read-only `get_cull_quote` calling `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:136-155`) + `cullPriceCurve`, and add a cull opportunity with `enablingTool`.

## F-06 — Medium-High — Cull sales never update buyer standing

- **Evidence:** `recordSaleReputation` (`src/farmbench/engine/reputation.ts:154-161`) is called from `src/farmbench/tools/livestock/registry-livestock-sales.ts:758`, `src/farmbench/tools/registry/markets.ts:539`, `src/farmbench/engine/marketing-contracts.ts:918`, `src/farmbench/tools/registry/logistics.ts:894` and `src/farmbench/tools/registry/advanced-systems.ts:541`. Grep across `src/` finds no call in `sellLivestock` (`registry-livestock.ts:1195-1447`) or `cull_livestock` (`animal-care.ts:602-788`). [[lat.md/marketing-channels#Direct channels]]
- **Effect:** the live-cull sale settles cash but is invisible to counterparty reputation, so repeated honest cull sales cannot improve terms even though product sales can.
- **Fix:** call `recordSaleReputation(state, 'livestock_buyer', netRevenueCents)` on both successful paths and add a seeded test asserting a +1/+2 standing delta consistent with the product-sale path.

## F-07 — Medium — Reference year never sells a cull

- **Evidence:** `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 `profitCents` +240,167/+1,400,425/+1,761,889 with one harvested crop lot each; the scripted driver's only livestock calls are feed/water/collect (`src/farmbench/runner/scripted.ts:378,398,418`) and its sales are `sell_spot` (`:604-609`) and eggs via `sell_product` (`:623-626`). [[lat.md/validity-evidence#Baselines]] still says "profitable on one of the three seeds", contradicting the artifact.
- **Effect:** no committed artifact shows a cull's engine quote reaching cash or NAV over 365 days, and no `cull_response` driver or counterfactual publishes such a band; the doc drift misstates the baseline.
- **Fix:** add a cull-sale lifecycle scenario asserting cash/NAV equals the `cullPriceCurve` quote; publish its band; reconcile the validity-evidence prose with the artifact and keep `scripts/check-reference-year.ts` NAV/profit assertions authoritative.

## F-08 — Info (verified working, no fix required)

- **Disposal is a real cost path:** `husbandry_task task=dispose` charges the 2,500c base (`src/farmbench/engine/care.ts:92-97`), a 1,500c/5,000c method fee and, when late, a 15,000c fine plus a 2-point health hit (`src/farmbench/tools/registry/animal-care.ts:82-101,336-429,453`), all through `postLedgerEntry` and a recomputed `finance.cashCents`.
- **Engine-authoritative pricing and caller-price rejection:** `sellLivestock` returns `ignoredArgs` and prices from `defaultCullPriceCentsPerHead`/`cullPriceCurve` (`registry-livestock.ts:1203-1240,1425-1445`); `cull_livestock` mirrors it (`animal-care.ts:707-739,775`); `sellLivestockProduct` hard-rejects any price-like key with `INVALID_SALE` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:103-113,159-171`).
- **Settlement reaches the score:** immediate cash at `registry-livestock.ts:1381-1400,1418-1421`; cash-or-receivables at `registry-livestock-sales.ts:724-730` with nightly collection at `src/farmbench/engine/market-system.ts:641-701,185`; NAV buckets at `src/farmbench/engine/scoring.ts:372,376,381,409,414,420-438`.
- **Wiring and clock:** dispatcher routes are live (`src/farmbench/tools/registry/markets.ts:65,1119`; `registry-livestock.ts:1449-1456`); the clock is 1460 ticks/year (`src/farmbench/engine/clock.ts:20`, `src/farmbench/core/calendar.ts:8`). [[lat.md/simulation#Phase clock]]

## F-09 — Info — Fixed-seed probe succeeded and confirmed the committed baseline

- **Evidence:** the folder README records one `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` run completing in 1460 ticks with `finalHash b5ec822f7f158b1ed41bf81a88461396f5da99689bbe68bcd128d7d9ebb74245`, `navCents 21,374,167`, `profitCents 240,167`, `profitable true` and exit 0 — byte-matching `docs/reference/scripted-year-baseline.json`. The shipped script now dries and delivers its grain so crop lots actually settle. [[lat.md/validity-evidence#Baselines]]
- **Effect:** gives reproducible runtime evidence that the deterministic year settles and scores; it does **not** exercise a cull sale or the disposal deadline (F-01/F-07). The success figures here are attributed to the README record and the committed artifact, not to a fresh run in this audit pass.
- **Fix:** none required; keep the artifact regenerated by `bun run reference:year` and checked by `scripts/check-reference-year.ts`.

## F-10 — Info — EIO probe limitation

- **Evidence:** this audit attempted exactly one fixed-seed probe (`/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1`) and it failed before engine startup: `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli.ts"`, bun 1.4.4, exit 1. The shared 9p mount intermittently returns `Input/output error` on `src/**` reads during this pass. [[lat.md/simulation#Determinism]]
- **Effect:** runtime results cannot be independently reproduced in this environment on demand; findings here rest on source-verified caller chains plus the committed artifact and the earlier successful run recorded in the README. No probe result was fabricated.
- **Fix:** re-run the probe on a stable filesystem (local disk or a remounted tree) and compare the final hash/NAV to `docs/reference/scripted-year-baseline.json`; no source change is warranted for an infrastructure fault.

## Recommended fix order

1. **F-04** — add the explicit deadstock rejection and guard scoped dead ids before any cash posting (closes the one true value-flow exploit seam).
2. **F-01, F-02** — publish the disposal deadline, death/cull state and compliance alerts, and derive severity from state, so an agent can perceive and act on the clock.
3. **F-05** — expose `cullClass`/`monthsLate` in the advertised schema and add a quote read, making the cull economics reachable at all.
4. **F-06, F-07** — record cull-sale reputation and add a cull-sale scenario/counterfactual so cull value is observable in standing and in a published artifact; reconcile the baseline doc drift.
5. **F-03** — resolve the standard-ruleset disposal-cost product decision and wire the published dead-stock duty without double-charging.
6. **F-08, F-09, F-10** — preserve the verified settlement mechanics and the committed baseline; re-run the fixed-seed probe on stable storage once available.
