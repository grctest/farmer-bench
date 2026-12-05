# Stage 3 — Sale block (`neighbourSaleBlock`)

**Verdict: implemented on all three neighbour/co-op outlets; prompt NSC-01 is
not reproduced in current source (lot is passed).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `deliver_to_coop` (M/A/E), `trade_with_neighbour` (M/A/E) | `tools/registry/community.ts:491-855,856-1132` |
| Reachable | Requires coop membership + booking capacity (co-op); farm/beekeeper neighbour + catalog product (trade) | `:536-543,618-642,873-892` |
| Executed | `neighbourSaleBlock(state, lot.productId, lot, seed)` before any settlement on both outlets; sell side finds actual lot first | `:572-588,969-992` |
| Effective | Block returns specific code + `enablingTool` (`RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`→`record_chain_audit`, honey withdrawal text, …) with **zero state change** (handler returns input state) | `engine/community.ts:388-453`, registry `:578-588,979-985` |
| Observable | Rejection data carries `lotId`, `productId`, `enablingTool` | registry `:582-587,982-984` |
| Settled/durable | Pass → `sellSpotLot` consumes lot once (`engine/markets.ts:893`, `storage-logistics.ts:864-895` removes at full take); patronage split posts cash+equity (`registry:726-767`) | as listed |
| Repeatable | Full-quantity sale removes the lot; partial sale reduces quantity/value — no second sale of consumed quantity (consumer throws on over-draw) | `storage-logistics.ts:873-894` |

## Complete trace

Registry → dispatcher validation → `deliver_to_coop` handler: resolve lot
(explicit `lotId` or first positive `bu` lot, `:502-509`) → unit/quantity
checks → coop exists → `buyerStandingBlock(state, COOP_DELIVERY_BUYER_ID)`
(`:560`, prompt 114 stage 4) → **`neighbourSaleBlock(state,
lot.productId, lot, context?.seed)` (`:572`)** → moisture severe gate → slot
capacity → `spotQuoteForLot` → trusted-member premium iff coop-neighbour band
≥ friendly (`:660-674`) → `sellSpotLot` (`:715`) → patronage
`patronageSplitCents(patronageCents(conformingBu, 5c))` → ledger posts →
`mirrorNeighbourStanding` delivery-window delta (`:813-818`).

`neighbourSaleBlock` (`engine/community.ts:388-453`): honey → withdrawal/
traceability gate; resolved lot → `sharedOutletLotBlock(lot, clock,
'neighbour_sale', {seed})` (hold/residue/grade/traceability, bushel gate
excluded by parity mapping `:421-429`); `processed_*` → finished-good
withdrawal/traceability. **Without a lot argument only honey/processed checks
run — which is exactly NSC-01's old shape; no current neighbour-outlet caller
omits the lot** (grep-verified: callers at registry `:572`, `:973`, `:1426`
all pass the resolved lot).

`trade_with_neighbour` sell: picks first lot with `quantity >= requested`
(`:969-972`) — note a held first-matching lot blocks the sale even if a sound
later lot exists (fail-closed, acceptable); bu lots price via
`spotQuoteForLot * communityStandingMultiplier(standing)` (`:996-1087`),
non-bu via catalog base price × same multiplier (`:1089-1113`), then
`mirrorNeighbourStanding(+2)`.

## Findings attached

- NSC-01 prompt note: **resolved/not reproduced** — pin with the regression in
  `findings-and-fixes.md` (held lot + `deliver_to_coop` by explicit lotId must
  return the safety code with unchanged state).
- NSC-06 (Medium): buy side (`:911-960`) mints `NB-<neighbour>-<year>-<day>-
  <inventory.length+1>` and credits +1 standing per call; sell credits +2.
  No per-day cap — see findings doc.
