# Findings and fixes — deadstock-versus-cull farmer

Severity-ranked findings from a source-verified v2 re-analysis of the deadstock-disposal and live-cull-sale loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; dispatcher registration, advertised schema, gate ordering, cash/reputation settlement and committed artifacts were checked. One fixed-seed `--seed 1` probe was attempted and blocked by injected `Input/output error` on `bun`/`src/**` after several retries; **no runtime result is claimed**, and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | Published 24–72 h severity-scaled deadline is not enforced at the live disposal tool; `disposalClock` always gets midpoint severity. | 1–4 |
| F-02 | Medium-High | `culls` observation quote is a `standing×(100−monthsLate)` proxy, not the engine cull curve; enabling tool points at processing. | 1, 5 |
| F-03 | Medium | Scoped dead-id rejection exists but `animalIds` is absent from the advertised `manage_livestock` schema. | 6, 7 |
| F-04 | Medium | `cullQuoteForHerd` read helper has one internal caller and no read tool; no quote before committing. | 5, 6 |
| F-05 | Low | Standard-ruleset late disposal accrues no autonomous cost; published 22,000¢ dead-stock duty has no production caller. | 3, 4 |
| F-06 | Medium | Published cull mechanic uses `cull_livestock`, not `sellLivestock`; no live-cull or disposal counterfactual; baseline prose drifted. | 8 |
| F-07 | Info (works) | Explicit deadstock rejection before cash, engine-authoritative cull pricing with ignored caller prices, real cash/standing/NAV settlement, 1460-tick clock. | 5–8 |
| F-08 | Info | Reference artifact publishes a cull scenario and balanced ledger; figures are from the committed JSON, not a fresh probe. | 8 |
| F-09 | Info | Fixed-seed probe unreproducible here (EIO); all findings source-verified + committed artifact. | all |

---

## F-01 — Medium-High — severity-scaled deadline is observation-only

- **Evidence:** `deadStockConditionSeverity` and `deadStockDeadlineHours` (`src/farmbench/engine/waste-system.ts:149-187`) implement the 24–72 h window. `observe-views.ts:581-589` and `staleDisposalClock` (`livestock-husbandry.ts:1106-1111`) derive severity from herd state. But the only production caller of `disposalClock` is `animal-care.ts:381-386`, which passes no health/disease/condition inputs, so `livestock-husbandry.ts:1035-1042` falls back to 0.5 → a fixed 48 h for every fine.
- **Effect:** a sick carcass can display a 72 h deadline and still be fined at 48 h; the agent cannot plan from the published clock. Night compounding that does derive severity is off in `standard` (`livestock-husbandry.ts:1157-1162`).
- **Fix:** pass `healthPct: herd.healthPct` and `diseaseSeverity: herd.disease?.severity` at `animal-care.ts:381`, publish the same enforced deadline in `sales.disposal`, and echo it in the `DISPOSAL_LATE` result.

## F-02 — Medium-High — cull observation quote is not the settlement quote

- **Evidence:** `observe-views.ts:544-566` builds `culls` from `cullClassForHerd` but computes `readQuoteCentsPerHead = max(1, round(standing × (100 − monthsLate)))` at `:561-564`, ignoring species base price, `cullPriceCurve` class multipliers and transport welfare. The live sale uses `defaultCullPriceCentsPerHead` + `cullQuoteForHerd` + `cullPriceCurve` (`registry-livestock.ts:1277-1321`). `enablingTool` is `'send_to_processing'` (`:565`).
- **Effect:** an agent planning from observation sees a price the engine will not pay and is directed to the processing action instead of the live-cull sale.
- **Fix:** call the shared pricer in the observation slice and set `enablingTool:'manage_livestock action:sell'`.

## F-03 — Medium — dead-id rejection is not reachable from the advertised schema

- **Evidence:** `saleGateForHerd` returns `DEADSTOCK_NOT_SALEABLE` (`livestock-cohorts.ts:1312-1330`), `sellLivestock` maps it to a registered code before cash (`registry-livestock.ts:1395-1405,1421-1438`; `tool-codes.ts:191,513`), and `parseAnimalScope` rejects dead ids (`livestock-cohorts.ts:793-801`). However `input-schema-fallbacks.json#tools.manage_livestock` omits `animalIds`/`animal_ids`/`cohortId`/`tag` though they are in broad `#all` keys; `registry.ts:239-252,396` keeps the provider-facing schema closed.
- **Effect:** a provider-driven agent cannot scope a sale to an individual, so the domain rule is invisible from the tool surface and the negative test fails at schema validation instead of teaching the rule.
- **Fix:** add the scoping keys to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` and return `enablingTool:'manage_livestock action:husbandry_task task:dispose'` with the rejection.

## F-04 — Medium — no read quote before committing

- **Evidence:** `cullQuoteForHerd` (`registry-livestock.ts:1213-1244`) has exactly one production caller (`:1290`, inside `sellLivestock`); no `get_cull_quote` tool is registered in `animalCareToolEntries` or anywhere else in `src/`.
- **Effect:** the documented "read-only cull quote" exists only as an internal helper; the agent must invoke the mutating sale to learn the price.
- **Fix:** expose a read-only `get_cull_quote` tool backed by `cullQuoteForHerd` with a `herdId` key in `input-schema-fallbacks.json`.

## F-05 — Low — no autonomous standard cost; duty uncharged

- **Evidence:** `advanceDisposalCompounding` (`livestock-husbandry.ts:1152-1162`) returns state unchanged unless `rulesetId==='realism_v1'` or `extendedSystems.enableDisposalCompounding===true`; no source assigns the latter. `wasteDutyCostCents` (`waste-system.ts:97`) has no production caller (only `public/engine-operations.ts:252` re-export and a local sum at `:265`), even though `DUTY_COST_CENTS.dead_stock = 22_000` (`:43,57`). [[lat.md/finance-night#Night finance internals]]
- **Effect:** in the default ruleset, leaving a carcass past the deadline costs nothing unless the agent voluntarily disposes and is fined; the published duty is documentation-only.
- **Fix:** decide the product intent; wire the duty into `advanceWasteNightTick` with a documented interaction against the 5,000¢ renderer fee, or remove the published constant.

## F-06 — Medium — artifact exercises the wrong cull path; prose drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `livestock_cull_auction` (`profitCents:-684`, `ledgerBalanced:true`) driven by `cull_livestock` (`src/farmbench/runner/scripted.ts:1127-1138`; tool at `animal-care.ts:820-828`), not `sellLivestock`. No disposal/mortality counterfactual exists. `README.md:3` and `lat.md/validity-evidence.md:11` quote figures that differ from the JSON's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** no committed 365-day evidence that a live cull's engine quote reaches cash, and no evidence for the deadstock cost path.
- **Fix:** add `live_cull_sale` and `disposal_compliance` mechanic scenarios asserting the cull quote and the 15,000¢ late fine with `ledgerBalanced:true`; reconcile the prose.

## F-07 — Info (verified working, no fix required)

- Explicit `DEADSTOCK_NOT_SALEABLE` rejection before any cash posting (`livestock-cohorts.ts:1312-1330`; `registry-livestock.ts:1395-1405,1421-1438`; code registered at `tool-codes.ts:191,513`).
- Engine-authoritative cull pricing with state-derived class/lateness and caller prices listed as `ignoredArgs` (`registry-livestock.ts:1263-1321,1535-1545`); `sellLivestockProduct` hard-rejects price-like keys (`registry-livestock-sales.ts:133-142,215-226`).
- Disposal is a real cost with no revenue (`animal-care.ts:357-420`); cash/NAV/standing settle for real (`registry-livestock.ts:1480-1535`; `scoring.ts#collectRawSums`).
- Gate chain (standstill/quarantine/withdrawal) and 1460-tick clock are live (`registry-livestock.ts:1344-1383`; [[lat.md/simulation#Phase clock]]).

## F-08 — Info — committed artifact, not a fresh probe

- **Evidence:** `docs/reference/scripted-year-baseline.json` `mechanicScenarios` includes `livestock_cull_auction` with `ledgerBalanced:true` and one `cull_livestock OK` tool code; main-year profit flags are checked bidirectionally by `scripts/check-reference-year.ts` ([[lat.md/validity-evidence#Baselines]]).
- **Effect:** source-verified evidence of a cull mechanism exists, but it is not from a fresh run in this audit and does not exercise `sellLivestock`.

## F-09 — Info — fixed-seed probe unreproducible here

- **Evidence:** one `--seed 1` probe attempt via `node_modules/.bin/bun` failed with `Input/output error` on the executable and on `src/**` imports after several retries; `bun --version` alone succeeded. No runtime result was observed or fabricated.
- **Fix:** re-run on stable storage and compare the final hash to the committed artifact; no source change warranted.

## Resolved since v1

- **No explicit deadstock rejection / latent unguarded dead-id seam** (v1 F-04) is fixed: `saleGateForHerd` returns `DEADSTOCK_NOT_SALEABLE` (`livestock-cohorts.ts:1312-1330`), `parseAnimalScope` rejects dead ids (`:793-801`), and `sellLivestock` rejects before cash with a registered code (`registry-livestock.ts:1395-1405,1421-1438`; `tool-codes.ts:191,513`).
- **Cull timing keys absent from advertised schema** (v1 F-05) is fixed: `input-schema-fallbacks.json#tools.manage_livestock` now includes `cullClass`, `monthsLate`, `head`, `headCount`, `transportCondition`; only `animalIds` remains missing (F-03).
- **Cull sales never updated buyer standing** (v1 F-06) is fixed: `sellLivestock` calls `recordSaleReputation(state,'livestock_buyer',netRevenueCents)` (`registry-livestock.ts:1525-1535`).
- **No cull-sale evidence / stale baseline** (v1 F-07) is substantially fixed: a `livestock_cull_auction` mechanic scenario is published in `docs/reference/scripted-year-baseline.json` (`scripted.ts:1127-1138`), though it uses `cull_livestock` and prose still drifted (F-06).
- **24–72 h window collapsed to 48 h** (v1 F-02) is partially fixed: `deadStockConditionSeverity` exists (`waste-system.ts:149-167`) and `staleDisposalClock`/observation derive severity, but the live `disposalClock` caller still omits it (F-01).
- **Deadstock/cull absent from observation** (v1 F-01) is fixed: `SalesObservation.disposal` and `.culls` slices exist (`observe.ts:680-690`; `observe-views.ts:544-600`), though the cull quote proxy remains wrong (F-02).

## Recommended fix order

1. **F-01** — pass state-derived severity into the live disposal clock so the published deadline is the enforced one.
2. **F-02, F-04** — make the cull observation quote engine-authoritative and expose `get_cull_quote`.
3. **F-03** — add scoping keys to the advertised schema so the deadstock negative test is reachable through tools.
4. **F-06** — publish live-cull and disposal-compliance mechanic scenarios; reconcile baseline prose.
5. **F-05** — resolve the standard-ruleset disposal-cost product decision and the unused duty constant.
6. **F-07, F-08, F-09** — preserve verified settlement mechanics and the committed artifact; rerun the seed-1 probe on stable storage.
