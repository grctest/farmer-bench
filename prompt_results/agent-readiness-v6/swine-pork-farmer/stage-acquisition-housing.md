# Stage 2: Acquisition and housing

Buy swine, order feed/minerals, provide confinement capacity.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `buy_livestock`, `order_input`, `create_housing`/`move_herd`. |
| Schema | `buy_livestock` species argument includes `swine`. |
| Registration/availability | `registry-livestock-sales.ts#buyLivestock`; housing tools in `registry/housing.ts`. |
| Handler | buys head, creates herd, charges cash; housing assigns capacity. |
| Engine mutation | herd added, cash/ledger debited, housing capacity consumed. |
| Scheduler/Night caller | livestock tick grows the herd. |
| Persisted state/invariants | `livestock` herd; `assertLivestock`; head limit `swine: 100` (`livestock-constants.ts:62`). |
| Observation/alert | arrival standstill (`livestock-husbandry.ts#arrivalStandstill`); housing notices. |
| Ledger/NAV | cash debit and inventory; herd NAV. |
| Source symbol | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: swine accepted by species normalization (`livestock.ts:53`).
2. Registration: single buy tool.
3. Availability: livestock domain prerequisite.
4. Handler: validates cash and catalog species.
5. Engine mutation: herd + cash.
6. Night: growth tick.
7. Invariants: herd state validated.
8. Observation: arrival standstill blocks immediate sale.
9. Ledger: one cash debit.
10. Evidence: source-verified.

Catalog swine head limit is 100 (`livestock-constants.ts:62`); confinement facilities exist (`src/farmbench/catalog/data/animals/animals.json:172-196`; path corrected in the enhancement pass - the catalog now lives under `src/farmbench/catalog/`).

## Verdict

Fully functional in source. Purchased pigs are not immediately saleable because of arrival standstill. Runtime not re-probed.
