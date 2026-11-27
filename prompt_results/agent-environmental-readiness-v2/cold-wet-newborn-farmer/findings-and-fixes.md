# Findings and fixes — cold-wet-newborn farmer

Original source-verified audit of the current tree (no live model provider). Read-only probes confirmed the observation fields, 447 tool registrations and committed reference profits.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| N-01 | High | No neonatal-protection NAV counterfactual or driver; seed 1 still unprofitable. | 7 |
| N-02 | Medium-High | Bedding-dry window is 2 days in observation/alerts but 7 days in settlement. | 1, 3 |
| N-03 | Medium-High | Brooder is a static asserted temperature with no ambient drift, priced heat action or visible target. | 4 |
| N-04 | Medium | `manage_livestock` does not advertise `microclimate`, `shelter` or `parturition`. | 1, 4, 5 |
| N-05 | Medium | Neonatal loss breakdown not persisted; discipline notices Night-only and 3-item capped. | 6 |
| N-06 | Medium | Head loss does not re-price `herd.valueCents` in NAV. | 7 |
| N-07 | Low | `newbornHeadFor` falls back to whole herd and ignores `colostrum.newborns`. | 5 |

## N-01 — High — no protection counterfactual

- **Evidence:** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no newborn lens; no cold-wet driver in `lifecycle-drivers.ts:48-70`; `docs/reference/scripted-year-baseline.json:14-45` seed 1 −470,673.
- **Why it blocks:** the persona must profit from protecting young stock, but no published arm compares protected vs neglected cohorts.
- **Fix:** add `neonatal_protection` lens and paired drivers with a seed-1 NAV/head band.

## N-02 — Medium-High — bedding window mismatch

- **Evidence:** `observe-views.ts:1391-1393` and `observe-alerts.ts:933-935` use `clock.day - lastBeddingDay <= 2`; `livestock-husbandry.ts:362-364` uses `clockOrdinal - lastBeddingOrdinal <= 7`.
- **Why it blocks:** the agent is shown a different `coldWetRisk` than the Night pass settles, so it cannot trust its own perception.
- **Fix:** one `BEDDING_DRY_DAYS` constant used by all three call sites, plus a seeded parity test.

## N-03 — Medium-High — brooder is a declared number

- **Evidence:** `registry-livestock-husbandry.ts#microclimateLivestock:1120-1213` writes `brooderTempC` directly; `assessBrooder` target curve (`livestock-ration.ts:530-558`) is not published in `HerdObservation` (`observe.ts:194-262`); no heat/fuel action exists.
- **Why it blocks:** a correct-looking one-time setting degrades to `BROODER_HOT` as chicks age, and the agent cannot see the target or verify protection.
- **Fix:** ambient drift + priced `heat_brooder` action + expose temperature/target/code in observation and a status read.

## N-04 — Medium — actions undiscoverable

- **Evidence:** `manage_livestock` description lists 16 actions but omits `microclimate`, `shelter`, `parturition`; all are dispatched (`registry-livestock-husbandry.ts:1481-1488`, `registry-livestock-followups.ts:1061`) and their keys exist in `input-schema-fallbacks.json`.
- **Why it blocks:** a description-following agent never tries the protection actions.
- **Fix:** advertise them with argument examples; add dedicated typed tools for microclimate/shelter.

## N-05 — Medium — losses unauditable

- **Evidence:** only free-text `HUSBANDRY_DISCIPLINE` notices survive (`livestock-tick.ts:564-575`), Night-only and capped to 3 (`livestock-husbandry.ts:417`).
- **Why it blocks:** the agent cannot attribute retained-head differences to protection, so it cannot learn or report the edge.
- **Fix:** persist a bounded per-herd neonatal loss breakdown and echo it in observation.

## N-06 — Medium — NAV does not price head loss

- **Evidence:** `scoring.ts:392-393` sums unchanged `herd.valueCents`; `zone-observability.ts:302-357` redistributes the same total.
- **Fix:** scale value by `head/priorHead` in `updateLivestock`.

## N-07 — Low — cohort fallback over-counts

- **Evidence:** `newbornHeadFor` (`livestock-husbandry.ts:124-130`) reads only `herd.newbornHead`, else `herd.head`, while births also write `colostrum.newborns` (`livestock-nutrition.ts:345-363`).
- **Fix:** consult both fields and cap to `herd.head`.

## Resolved since the prior audit

- **Protection opt-in/inverted (old F-01):** cold-wet block runs for any newborn herd with `shelterKind ?? 'open'` (`livestock-husbandry.ts:172-179,353-371`).
- **Losses on whole herd (old F-03):** `newbornHeadFor` cohort cap at `:376-382`.
- **Creep hardcoded (old F-04):** real litter size and reachable `CREEP_OK` at `:298-306`.
- **Brooder/creep schema keys (old F-06):** present in generated schema; residual discoverability gap is N-04.
- **No profitable seed (old F-08):** seeds 2–3 profitable; residual counterfactual gap is N-01.

## Recommended fix order

1. N-01 — add the neonatal-protection counterfactual and band.
2. N-02 — align bedding windows so perception matches settlement.
3. N-03 + N-04 — make brooders physical/visible and advertise the protection actions.
4. N-05 + N-06 — persist loss breakdowns and price head into NAV.
5. N-07 — tighten cohort resolution.
