# Stage 2: Acquisition

Buying dairy/beef/feedlot cattle, ordering feed/additives/minerals/bedding, and scheduling forage and pasture.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `buy_livestock` (`registry-livestock-sales.ts#buyLivestock`), `order_input`, `manage_forage`, `manage_pasture`. |
| Reachable | Partial | Housing caps dairy `40`, beef cow `40`, feedlot `60` (`engine/livestock-constants.ts#HERD_HOUSING_CAPS`); cash and delivery lead times not re-traced. |
| Executed | Partial | Purchase mutates herd/reserves; not re-probed. |
| Effective | Partial | Purchase age defaults and lactation seeding are engine-owned (`lat.md/livestock.md:81`). |
| Observable | Partial | Herd status/care reads. |
| Settled | Partial | Cash debit and herd asset value. |
| Repeatable | Partial | Cap- and cash-bound. |

## Trace

- Public tool/action: `buy_livestock` for `dairy_cow`/`beef_cow_calf`/`feedlot`; `order_input`; `manage_forage schedule|test|budget|status`; `manage_pasture assign|status`.
- Registration/availability: livestock-sales and forage/pasture groups.
- Handler: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- Engine mutation: herd create/restock, starter reserves, dairy lactation seed.
- Scheduler/Night caller: feed/forage consumption in the Night herd tick.
- Persisted state/invariants: `HerdState`, housing occupancy.
- Observation/alert: forage/test-turnaround alerts (`engine/forage.ts`).
- Ledger/NAV: cash debit; herd value in scoring.
- Source symbol: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- Evidence class: source-verified symbol + committed-artifact.

## Verdict

Partially functional. Acquisition is exposed and cap-bound; economics and delivery activation were not executed in this source-only pass.
