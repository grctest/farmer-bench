# Gate 4 — Propagating (sugar beet)

Verdict: **partial**.

## Trace tuple

- Public action: follow sugar beet in rotation, store lots together, sell a sample lot.
- Handler: `crop-quality.ts#rotationPathogenPressure` (sugar beet interval 3 years,
  `:1643-1659`), `#refinedRotationQualityFactor` (`:672`), `drying.ts#binMixingSpoilageShare`
  for grain (root lots use the shared-structure condition factor instead), `settledLotPriceCents`.
- Engine mutation: rotation quality factor at planting; shared clamp structure condition
  multiplier applies to every root lot in the structure (`crop-quality.ts:1448-1457`).
- Spread paths verified: rotation → next stand quality/yield; shared structure → lots; grade →
  cash.
- Persistence: `fieldHistory` (four seasons), clamp records, `plowRequiredNext`.
- Observation/recovery: plow alert, clamp protection.
- Buyer/disposal gate: settlement refusal matrix.
- Ledger/NAV: sale reduction; storage debit.
- Exact symbols: `rotationPathogenPressure`, `rootStructureConditionFactor`.
- Evidence class: **source-verified**.

## Gaps

- The clamp condition is caller-declared (SB-2), so rot spread across a shared clamp depends on
  what the agent reports, not on measured structure state alone.
- The next-season plow obligation is not enforced on the default zoned planting path (SB-1), so
  the rotation legacy can be skipped at a 15% price.
