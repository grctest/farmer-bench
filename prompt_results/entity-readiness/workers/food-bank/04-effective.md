# Gate 4 — Effective

**Verdict: Partial** (source-verified).

- Inventory, standing, reputation and the persisted receipt all change on an
  accepted donation; dependent reads consume persisted truth (`get_community`,
  `get_reputation`, `buildObservation`, `environmentalQualityBreakdown`).
- The safety gate reads the lot, never caller labels.
- Gaps: the crop-quality refusal is not re-evaluated at donation (FB-H2);
  reserved bushels are not protected (FB-M2); the admitted `product_id` alias is
  ignored (FB-M1); a caller's product label can misdescribe the resolved lot
  (FB-M4).

See [02-conditions-and-assignment.md](02-conditions-and-assignment.md),
[07-safety-and-traceability.md](07-safety-and-traceability.md) and links there.
