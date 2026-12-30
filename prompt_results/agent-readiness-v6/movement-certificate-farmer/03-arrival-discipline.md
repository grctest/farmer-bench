# Stage 3 — Arrival discipline

Question: after buying or introducing stock, does an early sale hit a
state-derived arrival standstill and a purchase-record/certificate requirement,
and is the same release path enforced by every sale outlet?

## Stage verdict

**Partially functional (source-verified)** — the purchase → 6-day standstill →
certificate requirement loop is real, state-derived and shared by every outlet
(deterministic check confirmed on `H-001`); the only drift is observational: the
arrival clock is missing from `standstill_status`, `get_herd_status.standstill`
and `get_livestock_movements.standstill` (MC-4). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `buy_livestock` (`M/A/E`), `manage_livestock` (`M/A/E`), `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product` | `livestock.ts:143-190`; `animal-care.ts:997,1173`; `markets.ts:1880` |
| Reachable | yes — `buy_livestock` has no herd predicate; the sale outlets require an existing herd | `livestock.ts:143` |
| Executed | yes — `buyLivestock` appends a `purchase` movement (`appendHerdMovement`), which also fills `purchaseOnFile` | `registry-livestock-sales.ts:2293,2384`; `livestock-movements.ts:166-199` |
| Effective | yes — deterministic check: purchase-only herd at day 1 → `STANDSTILL_BLOCK` (`daysRemaining: 6`); day 8 without a certificate → `CERTIFICATE_REQUIRED`; after `movement` at day 8 → gate `OK` with `MOV-0-8-H-001-2` | `livestock-husbandry.ts:1420`; `livestock-sale-gate.ts:553,758` |
| Observable & recoverable | partial — observation `herds[].standstill.daysRemaining` reports the 6 days and raises a `high` alert naming `get_livestock_movements`; the dedicated reads say inactive (MC-4) | `observe-alerts.ts:3646,5376`; `livestock-reportable.ts:359` |
| Settled & durable | yes — the earliest purchase row is pinned through `HERD_MOVEMENT_CAP` rollover, so arrival proof never disappears; movement ids/certs are high-water derived | `livestock-movements.ts:166-199`; deterministic check |
| Repeatable | yes — a later purchase re-arms the standstill from the latest purchase ordinal; a movement does not reset it | `livestock-husbandry.ts:1449-1454` |

## Traces

### `buy_livestock` (`M/A/E`, domain `livestock`)

| Field | Value |
|---|---|
| Handler | `buyLivestock` (`registry-livestock-sales.ts:1943`) |
| Engine mutation | `appendHerdMovement(kind:'purchase', …)` at `:2293` (restock) and `:2384` (new herd); no `certificateId` on the purchase row |
| Purchase proof | `purchaseOnFile = {yearIndex, day}` taken from the earliest purchase row |
| Arrival block | `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` blocks while `ordinal - latestPurchase < ARRIVAL_STANDSTILL_DAYS (6)` |
| Evidence class | source-verified |

### Where the arrival gate is enforced

| Outlet | Gate call | Result |
|---|---|---|
| `manage_livestock action=sell` (`sellLivestock`) | `liveHeadSaleGateBlock` → `livestockSaleGate` | `STANDSTILL_BLOCK` |
| `cull_livestock` | `liveHeadSaleGateBlock` (animal scope) | `STANDSTILL_BLOCK` |
| `process_livestock` | `livestockSaleGate` | `STANDSTILL_BLOCK` |
| `send_to_processing` | `livestockSaleGate` | `STANDSTILL_BLOCK` |
| `manage_livestock action=auction` | `livestockSaleGate` (immaturity waived) | `STANDSTILL_BLOCK` |
| `manage_livestock action=processor_delivery` | `livestockSaleGate` | `STANDSTILL_BLOCK` |
| `sell_product` (livestock product) | `livestockProductGateBlock` → `livestockSaleGate` per lineage herd | `STANDSTILL_BLOCK` |

All names and codes come from `livestockSaleEnablingTool`
(`livestock-sale-gate.ts:127`) and are the same on every outlet.

### Release path

1. Wait until 6 days have elapsed since the latest purchase movement
   (`ARRIVAL_STANDSTILL_DAYS = 6`).
2. Call `manage_livestock action=movement` to mint the first certificate (the
   arrival standstill also blocks this call until it lapses).
3. Sell: `certificateForHerd` now resolves the movement certificate.

## Notes

- `buy_livestock` itself does not issue a movement certificate, so a purchased
  herd that has never moved must call `movement` before any sale. This is the
  documented workflow (`lat.md/livestock-systems.md` §Movement, processing, and
  reportables).
- The arrival standstill is state-derived from the movement history (not a
  stored flag), so a caller cannot clear it; `IGNORED_MOVEMENT_CLEAR_FLAGS` are
  echoed and never honoured.
- `arrivalStandstill` is called **without** `purchaseOnFile` in the two
  observation projections (`observe-alerts.ts:3646,4999`), which only matters
  for a legacy herd that has `purchaseOnFile` and no purchase row (MC-8).

