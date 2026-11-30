# Identity-preserved / malting-barley contract grower — agent readiness v6
**Overall verdict: Partially functional. Limit-order and specialty identity gates are live; the specialty delivery deadline never reaches observation. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Specialty contracting, refuge-compliant seed, protein/identity gates, cleanout/refuge/audit settlement and sale-outlet parity are wired to live callers. One Medium observability defect remains: specialty delivery deadlines are exported but never reach `buildObservation`. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `specialtyIdentityGates`, `identityPreservedSettlementCents`, `maltingBarleySettlementCents`, `cleanoutEvidenceStatus` and `stewardshipAudit` have live settlement callers; `limitOrderFillHandling` checks `lienSaleGuard` and identity before `sellSpotLot`. Deadline publication is the gap (source-verified).

## Economic result

**Not verifiable, with one missed-deadline risk.** No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact). F25-01 can cause an unnoticed delivery miss rather than misstate a completed sale.

## Scope

Specialty/IP grain contract production only; no value-added processing, livestock or greenhouse except shared quality/label plumbing.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 0, Medium 1, Low 0. Findings now fixed in current source: **none**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-contracting.md](stage-2-contracting.md) | Fully functional |
| 3 | [stage-3-seed-refuge.md](stage-3-seed-refuge.md) | Fully functional |
| 4 | [stage-4-production.md](stage-4-production.md) | Fully functional |
| 5 | [stage-5-harvest-identity.md](stage-5-harvest-identity.md) | Partially functional (observability) |
| 6 | [stage-6-settlement.md](stage-6-settlement.md) | Partially functional (observability) |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F25-01 (Medium):** specialty delivery deadlines are exported but never published to observation, so the agent can miss the window

## Now-fixed items

- None.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F25-01 Medium. No prior identity-preserved finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
