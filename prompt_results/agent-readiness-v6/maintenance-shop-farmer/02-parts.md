# 45 §3.2 Parts — manage_shop action=order

Stage verdict: **Partially functional — lead-time seam defective for repeat orders** (source-verified; runtime not re-probed).

## Evidence matrix

| Surface | Registration / schema | Handler / engine | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_shop action=order partId quantity` | order 112.1 machinery M/A/E (`shop.ts:59-70`); no declared schema, generated fallback; reads partId/part_id, quantity (default 1) | `orderParts(state, partId, quantity, clock)` (shop.ts:156-211): closed catalog `SHOP_PARTS` (oil_filter 2,500c/2d, drive_belt 4,000/3d, hydraulic_hose 3,200/2d, bearing 5,500/5d, shear_pin 800/1d, :23-29); unknown → `UNKNOWN_PRODUCT`; distinct-part line cap `MAX_PARTS_LINES=12` else `RECORD_CAP_EXCEEDED`; cash check → `INSUFFICIENT_FUNDS` | balanced posting debit repairs/credit cash via `pay` (:134-153,205); **merged into existing line when part already present** (:186-194) | arrivals are *read-time* (`onHandParts` compares ordinal to clock) — no Night delivery pass needed; weathered by `addInfoDays` year wrap (:182-185) | one `PartsLine` per partId: quantity + single arrivesDay/arrivesYearIndex (:40-46) | success response **only `{id: partId}`** at tool layer (:67) — cost/ETA dropped (engine returns costCents :209) | cost posts once per order; parts stock itself carries no NAV bucket (consumed at job open, §4) | `shop.ts#orderParts:156`, `#onHandParts:214-221`, `#SHOP_PARTS:23`; tool `registry/shop.ts:59` | source-verified | **Effective: Fail for repeat orders** (F45-1) |

## Defect arithmetic (source-derived)

Existing line merge (:189-194): `quantity += floor(qty)`, `arrivesDay: line.arrivesDay ?? arrival.day`. A line always has `arrivesDay` set at creation, so:

- Order bearing day 1 (arrives day 6, qty 1). Order again day 3 (should arrive day 8): merged qty 2, arrivesDay stays day 6 → second bearing on-hand **2 days early**.
- Order again day 10 (line arrived day 6): merged qty 3, arrivesDay day 6 (past) → `onHandParts` returns 3 **immediately** — lead time entirely bypassed for every repeat order of a part already stocked once.

First orders of a distinct part are correctly future-dated. The defect is structural (single arrival per part line), not situational.

## Other checks

- **Quantity:** `Math.floor(quantity)`, rejects <1/non-finite (:165-167) — fractional 1.9 silently becomes 1 (F45-7 Low). No per-line quantity cap besides cash; cost = unit×floor(qty) (:176) — safe-integer overflow would fail the cash check rather than mint (cash < huge cost) in practice.
- **Arrival-year boundary:** `addInfoDays` wraps yearIndex correctly (:182-185); `onHandParts` compares absolute ordinals (:218-220). Pass for first orders.
- **Duplicate settlement:** each order call posts its own balanced payment — duplicates are new orders by design; merging is the only defect. No idempotency key on orders (retry = double order/double charge) — agent-visible via cash, Medium-Low (folded into F45-7).
- **On-hand gating consumer:** `openRepairJob` requires `onHandParts ≥ 1` (§4) — bypass above therefore directly unlocks jobs early.
