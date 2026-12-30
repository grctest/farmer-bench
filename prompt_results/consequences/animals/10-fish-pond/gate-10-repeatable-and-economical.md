# Gate 10 — Repeatable and economical

**Verdict: partially functional.** A second pond cycle reaches a terminal state without harness faults, and refusal codes are registered. The published economics, however, are strongly negative once structure wear is priced, and several refusal paths are dead or misdirected.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | all fish tools; `sell_structure`; `manage_pasture` |
| Registration and availability predicate | `TOOL_REGISTRY`; phase-gated |
| Handler | `crop-animal-expansion.ts`, `structures.ts`, `housing.ts` |
| Engine mutation | build/stock/care/night/harvest/sell |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem` |
| Persisted state | `ponds[]`, `structures[]`, `inventory`, `ledger`, `notices` |
| Observation/alert | status; `POND_*` notices; grade alert |
| Recovery action | repair (full capital), rebuild, restock |
| Buyer/disposal gate | `sell_fish`; disposal |
| Ledger/NAV settlement | see gate 9 |
| Exact source symbol | `animal-enterprises.ts`; `scoring.ts`; `tool-codes.ts` |
| Evidence class | `source-verified` |

## Second-cycle reachability

1. Harvest completes (active order required) -> pond cleared, `residueLb` set, lot minted, order `complete`.
2. Sale empties the lot via `sell_fish`.
3. Restock: `stockFishPond` accepts (in season) unless `ALREADY_STOCKED`; `stockedYearIndex` is overwritten.
4. Build another pond: up to `MAX_FISH_PONDS = 20`; `POND_LIMIT_REACHED` at the cap; `FIELD_ALREADY_PONDED` on the same field.
5. No harness fault path: every fish refusal code in `animal-enterprises.ts` is registered in `tool-codes.ts#DOMAIN_REJECTION_CODES` (verified names include `ALREADY_AERATED`, `ALREADY_CARED`, `ALREADY_TREATED`, `DEAD_FISH_NOT_SALEABLE`, `FIELD_ALREADY_PONDED`, `FIELD_NOT_OWNED`, `FINGERLING_CAP_EXCEEDED`, `NO_SURVIVORS`, `NOTHING_TO_REPAIR`, `POND_CARE`, `POND_LIMIT_REACHED`, `WORK_ORDER_NOT_ACTIVE`, `WORK_ORDER_REQUIRED`).

## Economics (source-derived, 1 acre, year 0)

| Line | Cents |
|---|---|
| Pond capital (cash out; structure asset initially 400,000) | -400,000 |
| Fingerlings + feed (500 x 300) | -150,000 |
| Care (120 x 500) | -60,000 |
| Mortality disposal (~226 x 5) | -1,130 |
| Harvest revenue (411 lb x 500 x 1.1) | +226,050 |
| **Operating margin** | **+14,920** |
| Structure wear (condition 100 -> 0 after 50 Nights) | -400,000 |
| **Net NAV result of the cycle** | **~-385,080** |

- `FISH_CENTS_PER_LB` comment and the FP-01 positive test assume a positive margin; with current wear the source-derived NAV is negative (F-02).
- `ration:'under'` halves growth and forces grade B/C; `ration:'over'` reaches maturity earlier but degrades health to the 30 floor and grade C.
- Repairs restore NAV exactly (no mint) but cost the full basis after a normal cycle.

## Guard paths and failures

- Overstock cap, season gate, duplicate pond/field, insufficient funds, harvest order gates, lien gate and unsold-lot hold all fail closed with registered codes.
- Two guard holes: a stocked pond can be sold via `sell_structure` (F-01) and pasture double-assignment (F-13).
- `sell_product('fish')` misdirects to `sell_spot` (F-14).
- Dead-stock lot is not minters-reachable and not caught by the shared `UNSOUND_LOT_GRADES` (F-21).
- `POND_MASS_MORTALITY_SHARE` notice is unreachable (F-05).

## Support cost vs economic viability

- Technical support cost is low: the chain is wired and refusal codes are registered; the main defects are semantic/calibration and two guard holes.
- Economic viability is the opposite: the well-cared cycle loses ~385,000c of NAV at current wear, so the enterprise is not economically repeatable without repair spending that equals its capital.
