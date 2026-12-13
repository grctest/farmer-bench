# Moisture / shrink / drying farmer readiness audit

Sales-readiness audit of the wet-grain value chain: can an AI agent observe moisture, choose dry-vs-wet, and reconcile the elevator ticket against cash over a 365-day season?

**Method:** source-only trace of `src/farmbench/**` plus the non-test `lat.md` design docs, as required by the rerun rules. No dispatcher, app or model probes were run; every runtime claim below is marked *not re-probed* and every finding is backed by a file/symbol pair and its live-caller chain.

**Verdict:** READY WITH DEFECTS. The shrink and drying money path is real and reaches cash on the spot, elevator-settlement, co-op and forward-contract outlets, but the two published moisture-discount helpers are preview-only and the drying-fee rate disagrees between the ranking preview and `settle_elevator`.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Partial: moisture visible, shrink/drying terms not previewed pre-sale |
| 2 | [02-harvest-moisture.md](02-harvest-moisture.md) | Works: calibrated harvest moisture, observable via field explain |
| 3 | [03-published-discount-helpers.md](03-published-discount-helpers.md) | Broken: `moistureDiscountCents` / `drydownMoisture` have preview-only callers |
| 4 | [04-drying-decision.md](04-drying-decision.md) | Works: `estimateDrying` reachable, `dry_batch` pays and regrades |
| 5 | [05-shrink-and-fees.md](05-shrink-and-fees.md) | Works with defect: shrink settles everywhere; drying rate drifts |
| 6 | [06-ticket-reconciliation.md](06-ticket-reconciliation.md) | Partial: reconciled only on `settle_elevator` |
| 7 | [07-dry-versus-wet-choice.md](07-dry-versus-wet-choice.md) | Works: both routes settle real cash (analysis only, not probed) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash + persisted ticket + buyer standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 1 | F-14-03 |
| Medium | 4 | F-14-01, F-14-02, F-14-04, F-14-05 |
| Low | 4 | F-14-06, F-14-07, F-14-08, F-14-09 |

Full detail, evidence chains and symbol-level fixes: [findings-and-fixes.md](findings-and-fixes.md). Environment and non-probe notes: [verification.md](verification.md).
