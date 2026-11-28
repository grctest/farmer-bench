# Pure tenant farmer (lease-only, zero owned acres) — agent readiness v6

Current-source re-audit (batch 064). One overall verdict: **Partially functional**.

Lease acquisition, plantable-field materialization, fixed-installment Night settlement, notice/renewal, acreage compliance and tenant NAV are wired in current source. Three source-verified boundary defects remain: scheduled share settlements are absent from the payable wall, flex rent is derived from cumulative whole-farm crop sales, and the exported `settle_crop_share` schema still advertises caller economics the handler discards. No runtime success is claimed.

## Technical support

**Partially functional.** All stage tools resolve once in `TOOL_REGISTRY`, handlers reach the lease engine, and the Night callers `leaseRentNight` and `settleDueCropShare` exist. A zero-owned-acre state is constructible by selling owned parcels; leased parcels materialize plantable fields. Crop-share settlement consumes a real graded `bu` lot at the engine price; flex rent is floored at the agreed annual rent.

## Economic result

**Not verifiable, with an attribution defect.** The former caller-forged money-mint is remediated, but flex revenue still comes from `accountBalanceCents(state.ledger, 'crop_sales')` — cumulative whole-farm sales, not leased-acre or current-year revenue. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**). Tenant profitability is not established.

## Scope

Lease-only tenure (fixed, flex, crop-share, grazing). Land purchase, permanent improvements and multi-decade forestry are out of scope; crop production is only the revenue side of the lease equation.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Claims are labeled **source-verified**, **committed-artifact** or **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 2, Low 1. Findings fixed since the prior audit: 0.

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

- **F20-01 (Medium):** `crop_share_settlement` is excluded from `PAYABLE_SCHEDULED_KINDS`, so pending flex/crop-share rent never appears on `get_upcoming_obligations`.
- **F20-02 (Medium):** Flex settlement reads whole-farm cumulative `crop_sales`, inflating landlord rent from unrelated sales.
- **F20-03 (Low):** `settle_crop_share` inputSchema still admits caller economics that are silently collected into `ignoredArgs`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
