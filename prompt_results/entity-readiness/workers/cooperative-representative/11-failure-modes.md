# Stage 11 — Failure modes

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Confirm named failures are real and consequential: unpaid capital call, missed delivery default, standing collapse, wrong-entity confusion with `npc-prairie`, premium on non-conforming grain. For each, verify the guard fails safely (no cash mint, no duplicated equity, no silently reset standing) and recovery is actionable through a public tool.

## Failure matrix

| Failure | Guard path | Fails safely? | Cash/equity integrity | Recovery tool | Finding |
|---|---|---|---|---|---|
| Unpaid capital call | `settleDueCoopCapitalCalls` → `settleOverdueCoopCalls` → `applyCoopCallDefault` | **No** — never reaches default; shifts forever | No write-down; call persists | `coop_capital_call` (pay/defer) | **COOP-C1** |
| Missed delivery | `applyDeliveryWindowMisses` 8 c/bu + delivery standing dock | Yes for cash; only delivery store docked | once-keyed loss, booking removed | `schedule_delivery` | **COOP-H1** (standing) |
| Standing collapse | `buyerStandingBlock` at score < 15 or listed | Yes (`BUYER_SUSPENDED`) | no sale | `get_market_standing` / `appeal_contract_default` | Partly reachable (default dead → collapse via calls impossible) |
| Wrong-entity with `npc-prairie` | `counterpartyKind('npc-*') === 'npc_farm'`; co-op ids `coop_buyer` | Yes | no terms leak | - | None |
| Premium on non-conforming grain | `neighbourSaleBlock` + severe moisture + shrink + grade quote | Yes | premium only on conforming bushels | fix lot / dry / `manage_storage` | None (quality gates hold) |
| Non-member delivery + patronage | `deliver_to_coop` only checks `coop !== undefined` | **No** — departed/failed member delivers and earns patronage | money mint to non-member | `get_coop_status` shows 0 shares but not gated | **COOP-C2** |
| Early-paid call reissue | `scheduleEngineCoopCapitalCall` reissues same id | **No** — double charge | extra call | none | **COOP-H6** |
| Non-contract crop delivery | no `crop_ids` gate | **No** | premium/patronage on excluded crop | none | **COOP-H5** |
| Call on departed membership | `coop_capital_call` not gated | **No** | equity restored on 0-share record | `join_coop` (after cooldown) | **COOP-H2** |

## Findings

- Non-conforming grain and entity confusion fail safely.
- The unpaid-call default, the non-member delivery/patronage mint, the early-paid-call reissue and the non-contract crop delivery do **not** fail safely.
- Recovery for a defaulted call is `pay_coop_call` (once the default is reachable after COOP-C1 is fixed), and the standing consequence is documented as not erased; however at present the default never fires.
