# Identity-preserved / malting-barley contract grower — agent readiness v6

Current-source re-audit (batch 064). One overall verdict: **Partially functional**.

Specialty programme signing, document filing, refuge-gated seed, planting provenance, protein/harvest quality gates and IP/malting settlement are wired in current source; prior sale-outlet, refuge-attestation, schema, relicensing and dedup findings are remediated. One source-verified defect remains: `specialtyContractDeadlines` is exported but has no caller, so the named specialty delivery deadline and its enabling tool are not published through observation. No runtime success is claimed.

## Technical support

**Partially functional.** All specialty tools resolve once; `specialtyIdentityGates` is consumed by the Night limit-order path as well as `settle_specialty_contract`; `refugeOrderGate` ignores caller attestations; `relicense_seed` requires a receipt and charges the stewardship fine. The only stale helper found is `specialtyContractDeadlines`.

## Economic result

**Not verifiable, with an observability gap.** IP premium versus failed-lot discount is engine-derived from persisted identity gates; the missing named deadline (F25-01) can cause an unobserved delivery miss. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).

## Scope

Specialty/IP grain contract production and identity settlement only; value-added processing, livestock and greenhouse out of scope except shared quality/label plumbing.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact**, **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0. Findings fixed since the prior audit: 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Contracting | [stage-2-contracting.md](stage-2-contracting.md) | Fully functional |
| 3 Seed and refuge | [stage-3-seed-refuge.md](stage-3-seed-refuge.md) | Fully functional |
| 4 Production | [stage-4-production.md](stage-4-production.md) | Fully functional |
| 5 Harvest and identity | [stage-5-harvest-identity.md](stage-5-harvest-identity.md) | Partially functional |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F25-01 (Medium):** `specialtyContractDeadlines` has no caller; `namedDeadlines` scans only `state.market.contracts`, so `specialty_delivery` and its `enablingTool: settle_specialty_contract` never reach `buildObservation`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
