# Custom-hire operator (selling field services) — agent readiness v6

One overall verdict: **Partially functional**.

Custom-work quoting/acceptance, contractor capacity/bookings, machinery/shop and standing helpers are wired to live Night callers in current source; prior no-caller and standing findings are remediated. Two current defects remain: accepted field-service jobs hardcode the `till` operation even for harvest and spraying services, and the two custom-job tools depend on the shared common schema key set rather than explicit per-tool entries. No runtime success is claimed.

## Technical support

**Partially functional.** `settleDueContractorBookings` now runs in `labor-system.ts`; `acceptCustomJob` applies standing and creates a capacity-bound work order; revenue is consistently `netCents` in record, result and ledger. The service-to-operation mapping is still broken (F26-01).

## Economic result

**Not verifiable, with a wrong field effect.** Published rate/units, caps and liabilities are engine-derived and caller marks are rejected, but the delivered operation is hardcoded to tillage, so a harvest/spraying service does not produce its advertised field effect. No fixed-seed run was executed; reference baseline is unprofitable on seeds 1-3 (committed-artifact).

## Scope

Sold field work and hauling services, machinery, fuel, upkeep and standing only; crop marketing and livestock out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Labels used: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 1, Medium 0, Low 1.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Capital | [stage-2-capital.md](stage-2-capital.md) | Fully functional |
| 3 Booking | [stage-3-booking.md](stage-3-booking.md) | Partially functional |
| 4 Delivery | [stage-4-delivery.md](stage-4-delivery.md) | Partially functional |
| 5 Revenue | [stage-5-revenue.md](stage-5-revenue.md) | Fully functional |
| 6 Standing | [stage-6-standing.md](stage-6-standing.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F26-01 (High):** `customJobFieldEffect` maps `custom_harvest -> combine_harvest` and `custom_spraying -> spraying`, passes the service into `contractorBookingWorkOrder` (which derives `harvest`/`spray`/`till` correctly), then overwrites the order with `operation: "till"` unconditionally. Every accepted field-service job therefore executes tillage on the neighbour field.
- **F26-02 (Low):** `quote_custom_job` and `accept_custom_job` have no hand-written `inputSchema` and no dedicated entry in `input-schema-fallbacks.json`; `offerId`, `hours`, `completed` and `daysLate` validate only because they belong to the shared common key set, so a future rename silently narrows the advertised service surface.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
