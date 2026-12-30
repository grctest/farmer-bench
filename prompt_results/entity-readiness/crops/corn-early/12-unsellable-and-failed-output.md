# 12 — Unsellable and failed output

**Scope:** severe-moisture refusal, sample grade, mycotoxin, failed IP contract, elevator rejection, fallback paths and invariants that stop a rejected lot minting cash or selling twice.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Effective | Severe-moisture (22%) lot grades `sample` | pass — `settledLotPriceCents` + `effectiveGradeForLot` | source-verified |
| Effective | Mycotoxin index ≥ 50 → sample at every outlet | pass — `mycotoxinRiskIndex`, `effectiveGradeForLot` | source-verified |
| Effective | IP off-type/cleanout failure blocks premium | pass — `specialtyIdentityGates` (`allMet`) → `failedLotPriceCents` | source-verified |
| Effective | Contract fallback factor | pass — `CONTRACT_FALLBACK_FACTOR = 0.8`, `contractSettlementMode`, `CONTRACT_DISCOUNTED_CROPS` (corn is a commodity, so no contract discount) | source-verified |
| Effective | Rejected lot cannot sell twice | pass — `assertLotSaleable`/single settlement; refund/sale key 400-456 | source-verified |
| Effective | State invariants | pass — `assertStateInvariants` runs after ticks | source-verified |
| Effective | Disposal/hard stop for unsellable lot | pass — `refusedSaleDisposal`, `unsellableCropRefusal` | source-verified |
| Effective | Failed-stand / unharvested carry-over | **partial** — unharvested marker missing (F-02) | source-verified |
| Effective | Non-RMA vs insurance gap | **caveat** — provisional RMA profile means prevented-planting coverage exists (F-05) | source-verified |

## End-to-end trace

1. **Grade degradation:** a wet, hot or mouldy lot is graded through `effectiveGradeForLot` (moisture > severe gate, mycotoxin ≥ 50 → `sample`).
2. **Outlet refusal:** `settledLotPriceCents` runs `cropQualityRefusal` before pricing; an unsellable lot returns `priceCentsPerUnit: 0` with a specific refusal code and a disposal path rather than a cash mint.
3. **IP failure:** a failed `specialtyIdentityGates` check (off-type, cleanout, isolation) prevents the `ip_corn` premium and routes the lot to the commodity/failed-lot basis.
4. **Fallback:** commodity `corn` is not in `CONTRACT_DISCOUNTED_CROPS`, so an unsigned lot settles at the spot quote; `CONTRACT_FALLBACK_FACTOR` (0.8) applies only to the discounted-crop set.
5. **Invariants/replay:** `assertStateInvariants` validates idempotency and prevents a rejected or already-sold lot from becoming cash; a replayed sale posts once.

## Stage verdict

**Functional (source-verified).** Refusal, grading, fallback and invariant paths prevent a rejected lot from minting cash. The missing unharvested marker (F-02) is the only carry-over gap; the RMA provisional profile is a documentation/design inconsistency (F-05). No runtime probe was performed.
