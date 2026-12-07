# Stage 5 — Refusal before quote

Tactic: see whether a gate merely docks the price afterwards instead of refusing
the lot before a premium is computed.

## Evidence matrix

| Field | Value |
|---|---|
| Honey | `apiarySaleBlocked` checked at `market-channels.ts:897` and `markets.ts:914`, before any pricing |
| Specialty | identity gates return `IDENTITY_GATES_FAILED` with `settlementCents: 0` before `ipSettlementCents` (`markets-specialty.ts:1163-1233`, `1373`) |
| Spot/grade | `settledLotPriceCents` returns a refusal object with `priceCentsPerUnit: 0` before value math (`market-sale-paths.ts:583-613`) |
| Observed codes | `HONEY_RESIDUE_VIOLATION`, `HONEY_WITHDRAWAL_ACTIVE`, `IDENTITY_GATES_FAILED`, `CROP_QUALITY_REFUSED`, `UNSELLABLE_CROP` |
| Evidence class | source-verified |

## Per-gate trace

- **Refusal precedes quote:** all three paths return a rejection/zero payable
  before a premium figure is produced. `ipBaseCents` is only computed after the
  gate check.
- **Malting:** a claim without persisted spec returns `MALTING_SPEC_REQUIRED`
  with `settlementCents: 0` (`markets-specialty.ts:1425-1502`).
- **No silent dock:** failed gate does not merely reduce the premium; the lot is
  refused.

## Conclusion

Refusal-before-quote holds for honey, specialty identity and graded spot.
Fully functional; no finding.
