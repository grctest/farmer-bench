# Pure tenant farmer (lease-only, zero owned acres) — agent readiness v6

One overall verdict: **Partially functional**.

Lease acquisition, plantable field materialization, fixed-installment Night settlement, notice/renewal, acreage compliance and tenant NAV are wired in current source. Three current boundary defects remain: scheduled share settlements are invisible on the payable wall, flex rent is computed from whole-farm cumulative crop sales rather than the leased acreage, and the exported `settle_crop_share` schema still advertises caller economics that the handler now ignores. No runtime success is claimed.

## Technical support

**Partially functional.** All seven stage tool paths resolve in `TOOL_REGISTRY` with one registration each; the public handlers reach the lease engine and the Night callers exist. A zero-owned-acre state is constructible by selling owned parcels via `sell_land`; leased parcels materialize plantable fields with generated IDs. Fixed rent settles in `leaseRentNight`; crop-share/flex settle in `settleDueCropShare` from `lending-night.ts`.

## Economic result

**Not verifiable, with attribution defects.** The old caller-forged money-mint is remediated (crop-share now requires a real graded `bu` lot and engine price; flex rent is floored at `annualRentCents`), but flex revenue still comes from cumulative whole-farm `crop_sales`. No fixed-seed run was executed; reference baseline is unprofitable on seeds 1-3 (committed-artifact). Tenant profitability is not established.

## Scope

Lease-only tenure: fixed, flex, crop-share and grazing. Land purchase, permanent improvements and multi-decade forestry out of scope; crop production only as the revenue side of the lease equation.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Labels used: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 2, Low 1.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Lease acquisition | [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Fully functional |
| 3 Farming leased acres | [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Fully functional |
| 4 Rent and settlement | [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) | Partially functional |
| 5 Renewal and exit | [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) | Fully functional |
| 6 Compliance and acreage | [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not functional |

## Top open issues

- **F20-01 (Medium):** `settle_crop_share` schedules items of kind `crop_share_settlement`, but `upcomingObligationItems` only admits `contractor_booking`, `lease_payment` and `coop_capital_call`; the pending flex/crop-share rent is absent from `get_upcoming_obligations` payable wall.
- **F20-02 (Medium):** Flex settlement revenue is `Math.max(0, accountBalanceCents(state.ledger, "crop_sales"))`, i.e. cumulative whole-farm crop-sales revenue across all leases and years, not revenue attributable to the leased acreage or the current year; landlord rent can be inflated by unrelated sales.
- **F20-03 (Low):** The exported `settle_crop_share` inputSchema still admits `bushels`, `quantity`, `price`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents` and `flexSharePct`; the handler collects them into `ignoredArgs`. A provider can express caller economics that are silently discarded, which is materially misleading after the caller-trust remediation.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
