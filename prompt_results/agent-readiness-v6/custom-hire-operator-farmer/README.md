# Custom-hire operator (selling field services) — agent readiness v6
**Overall verdict: Partially functional. Custom-job field effects now preserve the contracted operation; only the quote/accept schema fallback is missing. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Custom-work quoting/acceptance, contractor capacity, fleet/shop, ancillary income and standing are wired to live callers. A formerly High defect that forced every field-service job to till is now FIXED in current source; one Low schema-drift finding remains. No runtime success is claimed.

## Technical support

**Fully functional in current source.** `customJobFieldEffect` now keeps the service-derived operation (F26-01 fixed); `settleDueContractorBookings` has a live Night caller; `acceptCustomJob` records standing and a balanced ledger posting. Only the non-dedicated fallback schema (F26-02) remains (source-verified).

## Economic result

**Not verifiable, with one Low schema drift.** No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Selling field work and hauling services to neighbours; no crop/livestock production depth except where a job needs a field or machine.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 0, Medium 0, Low 1. Findings now fixed in current source: **F26-01**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional (Low) |
| 2 | [stage-2-capital.md](stage-2-capital.md) | Fully functional |
| 3 | [stage-3-booking.md](stage-3-booking.md) | Fully functional |
| 4 | [stage-4-delivery.md](stage-4-delivery.md) | Fully functional (fixed) |
| 5 | [stage-5-revenue.md](stage-5-revenue.md) | Fully functional |
| 6 | [stage-6-standing.md](stage-6-standing.md) | Fully functional |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F26-02 (Low):** quote_custom_job/accept_custom_job lack dedicated fallback schema entries

## Now-fixed items

- **F26-01 (was High):** field-service work orders now keep the service-derived operation instead of forcing till

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F26-02 Low. F26-01 (High) resolved; V26-01..04 re-verified remediated.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
