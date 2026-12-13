# Verification - TMR ration

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider. Under the batch rules a minimal probe is allowed only with explicit operator authorization, which was not present.

## Verified (source-verified)

- `tmr-ration` is a catalog feed row at 45c/kg with `supplier_id: null` and an on-farm note (`src/farmbench/catalog/data/products/feed.json:100-115`).
- `SPECIES_RATIONS.dairy_cow` requires `tmr-ration`; `TMR_COMPONENTS` is hay, silage, cattle-grain, mineral-mix (`src/farmbench/engine/livestock-ration.ts:90-103`).
- `evaluateRation` returns the label-only dairy result 0.75 before reading fed components (`livestock-ration.ts:255-267`), then scores the TMR component set (`:281-295`).
- `order_input` resolves a caller-named supplier when the product has none, and `placeInputOrder` checks only the supplier's category list (`src/farmbench/tools/registry/inputs.ts:179-186`, `src/farmbench/engine/input-market.ts:623-633`).
- `order_input` posts `prepaid_expenses`/`cash`; delivery posts `inventory`/`prepaid_expenses`; feed consumption posts `feed`/`inventory` (`input-market.ts:833-846`, `1076-1092`; `src/farmbench/engine/livestock-tick.ts:682-704`).
- `mix_tmr` validates four component lots, consumes them, mints `TMR-<year>-<day>-<n>` with `components`, `grainSharePct` and `tmrMix`, posts fuel/wear, and stamps the dairy top-dress (`inputs.ts:657-1192`).
- The feed handler passes `persistedMix` as `mixedComponents` (`registry-livestock.ts:601-645`), debits only the mixed lot for a mixed lot (`:854-857`), stamps `lastRationChange*` only on an "abrupt" switch (`:689-696`, `983-988`), and stamps `fedTMRUntil*` on any `tmr-ration` feed (`:933-996`).
- `herdDiscipline` consumes completeness for gain, milk and health, and applies `rationSwitchPenalty` from the persisted stamp (`src/farmbench/engine/livestock-husbandry.ts:288-380`).
- Live consumers apply those multipliers: `livestock-tick.ts:558-564` (gain), `:1589` -> `livestock-tick-helpers.ts:512-540` (milk), `src/farmbench/engine/livestock-cohorts.ts:660-694` (per-head `dailyGainCeilingKg` cap).
- `deriveMilkComponents` and `milkSettlementMultiplier` are `volume-only` (`src/farmbench/engine/dairy-operations.ts:1190-1223`, `1232-1269`).
- The feed handler computes grain inclusion from the `tmr-ration` label and applies `sortingWastePct` (`registry-livestock.ts:816-828`; `livestock-ration.ts:775-781`).

## Not verified

- Runtime success of a full dairy TMR cycle (buy/mix -> feed -> Night gain/milk -> milk sale).
- Economic margin of TMR feeding.
- Any fat/protein response beyond the source-declared `volume-only` basis.
- Lot-id uniqueness under concurrent or replayed mixing (source inspection only).

## Queries used

- `grep` over `src/farmbench` for: `TMR_COMPONENTS`, `SPECIES_RATIONS`, `evaluateRation(`, `tmr-ration`, `tmrMix`, `mix_tmr`, `mixedComponents`, `fedTMRUntil`, `outputMultiplier`, `rationOutputDebitPct`, `rationSwitchPenalty`, `dailyGainCeilingKg`, `deriveMilkComponents`, `milkSettlementMultiplier`.
- Direct reads of `livestock-ration.ts`, `registry-livestock.ts`, `inputs.ts`, `input-market.ts`, `livestock-husbandry.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-cohorts.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `feed.json`, `animals.json`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | TMR-01..TMR-06, and the provenance half of TMR-07 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

TMR-07's economic claim is source-verified as provisional pricing plus **needs-runtime** for any margin statement.
