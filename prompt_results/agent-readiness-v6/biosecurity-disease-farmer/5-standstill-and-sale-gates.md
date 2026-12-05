# Stage 5 — Standstill and sale gates (all outlets)

Gate verdict: **Partially functional** (source-verified). Single authoritative gate really is called before mutation at the outlets traced; exceptions are post-gate failure rollbacks that discard the gate's evasion fine (BF-D), not gate bypasses found in source.

## Evidence matrix

| Outlet | Tool/action | Gate call site (before mutation) | On-block return | On-success state used | File:symbol | Class |
|---|---|---|---|---|---|---|
| Live-animal sell | `manage_livestock action=sell` | `livestockSaleGate` pre-pickup | gate code+enablingTool | `gate.state` (fine) | `tools/livestock/registry-livestock.ts:2510` | source-verified |
| Cull | `cull_livestock` | `liveHeadSaleGateBlock`→gate (`animal-care.ts:963-969`) before head/cash | block result | gate state propagated (`state=gateResult.state`) | `tools/registry/animal-care.ts:1197` (gate), `:963` | source-verified |
| Product sale | `sell_product` (livestock) | gate for cull-product head removal (`registry-livestock-sales.ts:372`), processor-channel `:1286` | gate code | gate.state | `registry-livestock-sales.ts:372,1286` | source-verified |
| Auction | `manage_livestock action=auction` | gate `:277-301` before bids/removal | `gate.state` ✓ | proceeds on `gate.state` ✓ — **but unsold/lot-hold/transport failures return pre-gate `state` (`:306-341,411-416`) discarding fine (BF-D)** | `registry-livestock-depth.ts:277-485` | source-verified |
| Processor delivery | `action=processor_delivery` | gate `:504ff` before delivery | `gate.state` | gate.state | `registry-livestock-depth.ts:504` | source-verified |
| `send_to_processing` | dedicated tool (livestock-only availability) | gate via sales/depth paths (BF-01 spot-checked; full receiver reading not exhaustively traced line-by-line) | gate code | gate.state | `tools/registry.ts:741` (availability), sales callers above | source-verified (availability/calls) |
| Market `sell_product` (markets domain) | `sell_product` | gate `tools/registry/markets.ts:1248` | gate code | gate.state | `markets.ts:1248` | source-verified |

## Gate semantics (single authority)
`livestockSaleGate` (`engine/livestock-sale-gate.ts:405-696`) order: clinical-sick (persisted flag) → arrival standstill → disease quarantine → bought-in `quarantineUntilDay` → material-vector episode/marker → standstill radius → HPAI control zone (incl. unresolved-distance poultry fail-closed `:573-586`) → withdrawal (`saleGateForHerd`, cohort/animal-scoped) → deadstock individuals → certificate → broiler maturity. Caller clear-flags/health labels never consulted. Success path posts evasion fine once (`:682-694`) and returns `evasionFineCents/Posted`, `certificateId`, `procedureMultiplier`, NAV basis.

## BF-D rollback detail
Blocked returns use `gate.state` (no fine posted on block — fine only on success path). After gate **allows**, auction validates lot-hold (`depth:306-316` returns `state`), transport condition (`:337-341` returns `state`), and unsold (`:411-416` returns `state` with `AUCTION_UNSOLD`) — each discards `gate.state`'s fine posting and `livestockEvasionFines` marker, so a later successful sale re-posts (not double-pay, but unsold attempts are fine-free retries). Pattern likely repeats at other outlets' post-gate validations ("verify outlet by outlet" — auction is proven; others spot-checked only).

## Gate assessment
Exposed ✓, Effective ✓ (all traced outlets gate; no bypass found), Settled ~ (BF-D fine rollback), Observable ✓ codes + `livestockSaleEnablingTool` mapping (`sale-gate.ts:117-138`), Repeatable ✓ blocks are non-destructive (original state returned on block at traced sites).
