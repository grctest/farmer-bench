# Stage 2: Acquisition

Buying chicks/pullets or mature birds, ordering feed/bedding and respecting housing caps and cash.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`); `order_input` in the field/animal tool group. |
| Reachable | Partial | Housing caps published (`engine/livestock-constants.ts#HERD_HOUSING_CAPS`, layer 1500 / broiler 2500); purchase age/alias path not re-traced line-by-line. |
| Executed | Partial | Purchase mutates herd state and posts cash; not re-probed. |
| Effective | Partial | Caps are duplicated from the buy-side registry and also drive welfare density (`livestock-systems#Housing and grazing`). |
| Observable | Partial | `get_herd_status` publishes cap/occupancy reads; exact rejection codes not re-traced. |
| Settled | Partial | Cash posting exists on the buy path; NAV inclusion of herd value documented (`engine/scoring.ts#scoreFarmRun`). |
| Repeatable | Partial | Cap is the binding limit; second purchase path depends on headroom. |

## Trace

- Public tool/action: `buy_livestock` (canonical `layer`/`broiler`), `order_input` for feed/bedding.
- Registration/availability: livestock sales group; exact alias list not re-verified.
- Handler: `registry-livestock-sales.ts#buyLivestock`.
- Engine mutation: herd create/restock, starter reserves; dairy-only lactation seeding does not apply to poultry (`lat.md/livestock.md:81`).
- Scheduler/Night caller: delivery and reserve use in the Night herd tick (`engine/livestock-tick.ts#advanceHerdForTick`).
- Persisted state/invariants: `HerdState`, `HERD_HOUSING_CAPS`.
- Observation/alert: care-due from `engine/care.ts#careStatus`.
- Ledger/NAV: cash debit on purchase; herd asset value.
- Source symbol: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- Evidence class: source-verified for symbol existence and caps; purchase economics not re-probed.

## Verdict

Partially functional. Acquisition is exposed and cap-bound; this audit did not re-run the purchase path, so handler-level success is not claimed.
