# Stage 7 — Profit

> **Post-remediation status (2026-12-31):** the DC-03 outlet price inversion is fixed; `cull_livestock` and `manage_livestock action=sell` now share the class-curve quote. The audit below is retained as the pre-remediation snapshot.

Compare disciplined, overholding, overpaying and gate-blocked turnover through
milk, cull receipts, replacement cost, inventory/receivables, cash and NAV.

Evidence class: `source-verified` arithmetic and code paths. Runtime: not
re-probed; no seed establishes this persona's profitability.

## Settlement chain

| Event | Code path | Ledger / NAV |
|---|---|---|
| Buy replacement | `buyLivestock` (`registry-livestock.ts:3539`) → `buyLivestockFromSales` (`:1943`) | `postLedgerEntry` debit `livestock`, credit `cash` (+ starter feed inventory); herd `valueCents` += cost; dairy premium posts the same balanced pair and adds to `valueCents` |
| Milk collection | `manage_livestock action=collect` / `manage_dairy` | inventory lot created; cash on `sell_product` |
| Cull via `cull_livestock` | `recordSale` (`animal-care.ts:270`) | cash debit, `livestock` credit for removed book value, `livestock_sales` margin; `removeHead` removes proportional `valueCents` |
| Cull via `manage_livestock action=sell` | `livestockSaleBookValueEntries` + `postLedgerEntry` | same pattern, net of commission/transport |
| Auction | `auctionSale` + `livestockSaleBookValueEntries` | cash net of commission/yardage/shrink |
| Processor delivery | receivable scheduled row | **not cash on the day**: `scheduled` receivable, settled by Night `settleDueProcessing` (cash + `missedPickupCents` write-off) |
| `process_livestock` | mints inventory lot | inventory value, then `sell_product` cash |
| Run score | `scoring.ts#scoreFarmRun` (`:1408`) | NAV includes cash, receivables, inventory, livestock value |

Invariants: `state/invariants.ts#assertStateInvariants` (`:256`) runs at Night
close and snapshot reads; `invariants-livestock.ts#assertLivestock` (`:514`)
checks herd quantities/health/ids and `assertHousingInvariants`. Settled cash
must equal the ledger `cash` balance (`accountBalanceCents`).

## Source-derived per-cow arithmetic (one open dairy cow, one 305-day cycle)

Using calibrated values: peak yield 92.5 lb/day ≈ 41.96 kg/day, Wood curve
(`b=0.2, c=0.0035`), class III midpoint 1850 c/cwt ≈ 40.79 c/kg, feed 22 kg/day
at nominal 30 c/kg, purchase 200,000 c, cull weight 600 kg at 233 c/kg with
condition 3 (factor 0.80 → 125,820 c).

| Item | Value (cents) | Note |
|---|---:|---|
| Milk revenue, 305 days | ~433,873 | ~34.9 kg/day average |
| Feed, 305 days | −201,300 | 22 kg × 30 c × 305 |
| Dry-period feed, 60 days | −39,600 | 22 kg × 30 c × 60 |
| Replacement purchase | −200,000 | catalog price |
| Cull receipt (default, condition 3) | +125,820 | `defaultCullPriceCentsPerHead` |
| **Net per cow-cycle** | **~118,793** | ≈ $1,188/head/year, before equipment, labour, energy, and the milk sale outlet's own fees |

This is an arithmetic feasibility result, **not** a runtime profitability claim.
A disciplined turnover at this cadence is source-plausible.

## Comparing strategies (source-derived)

| Strategy | Effect |
|---|---|
| Disciplined (cull on class, buy replacement, milk full lactation, cull at dry-off) | positive net as above; the milk outlet and replacement gate are functional |
| Overholding past dry-off | loses milk value per day while paying 660 c/day feed; `shouldDryOff` exists but no automatic dry-off enforces it |
| Overpaying | first dairy purchase is an open heifer at catalog price (no lactation premium), but once a mid-lactation dairy herd exists a top-up purchase adds `dairyReplacementValuation` premium (~60 × daily milk value ≈ 80,000–102,000 c/head at days 60–150). Paying that premium for an open replacement joining a herd is the design's "receiving herd" pricing; it is not caller-controllable |
| Gate-blocked turnover | `cull_livestock` / `sell` refusals return before cash; a shipment blocked by standstill costs only the ordinary feed, not phantom revenue |
| Outlet arbitrage (DC-03) | routing a `dairy_cow`-class cull through `cull_livestock` yields ≈ 0.97 × default instead of ≈ 0.57 × default via `manage_livestock action=sell` — an extra ≈ 50,000 c/head at 600 kg × 233 c × 0.80. This makes the advertised class quote non-binding and is the main economic defect |

## Receivables and durability

- `send_to_processing` / `processor_delivery` do not credit cash on the day;
  they append a `scheduled` processing row with `missedPickupCents` and a
  `dueDay`. Night's `settleDueProcessing` (`market-system.ts:1150`) pays
  collected receivables and writes the missed-pickup shortfall off to `losses`
  once (`PROCESSING-MISSED-PICKUP:${item.id}`). A crash before settlement leaves
  the receivable on state; a second tick cannot pay it twice.
- `buy_livestock` premium posts into `herd.valueCents` so NAV and cash agree;
  `assertStateInvariants` rejects a mismatch.
- The empty-stall path leaves the herd row at head 0 (`cull_livestock` does not
  splice), so a restock rejoins the same row and the loop repeats.

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | pass — outlets and settlement are reachable |
| Reachable | pass |
| Executed | pass |
| Effective | **partial** — settlement/NAV are sound, but DC-03 makes outlet choice economically incoherent |
| Observable | pass — receipts, ledger, NAV, observation |
| Settled / durable | pass — balanced ledger posts, receivables settled once, invariants and scoring include livestock/cash/inventory |
| Repeatable | pass — same herd row can be restocked and culled repeatedly through a season |
| Economical | **not established** — source arithmetic is positive, but no fixed-seed 365-day run was executed |

