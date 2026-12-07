# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Runtime not re-probed. Counts: Critical 0 · High 1 · Medium 0 · Low 2.

---

## F1 (High) — `settle_specialty_contract` bypasses the single sale-grade and hold gate

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/markets-specialty.ts:1261-1265`
  (grade from `lot.grade`), `:1272-1305` (pricing), tool at `:811`
  (`settle_specialty_contract`). Compare the shared gate
  `src/farmbench/engine/drying.ts:970-1064` and
  `src/farmbench/engine/market-system.ts:1414`.
- Why it matters: the seam's core claim is that every outlet reads one
  persisted grade truth. This outlet uses `lot.grade` directly and never calls
  `effectiveGradeForLot` or `lotGradeHoldQuarantineBlock`. A lot that is
  `sample` at spot/elevator because it is heating, wet, or over the mycotoxin
  threshold can settle here at its stored grade (e.g. `US No. 1`), and a
  held/quarantined lot is not stopped. That is an economic exploit and a
  compliance gap.
- Exact fix: before pricing, compute
  `const gated = effectiveGradeForLot(lot);` and refuse or downgrade when
  `gated === 'sample'`; also run `lotGradeHoldQuarantineBlock(lot, state.clock)`
  and return its code/enabling tool. Use `gated` (not `lot.grade`) as the
  `grade` input to `settledLotPriceCents`.
- Positive regression: a lot with `moisturePct` above the wet threshold or a
  high `donRiskPct` is refused at `settle_specialty_contract` with the same code
  as `sell_spot`, and a clean lot still settles.
- Negative regression: a caller-supplied `grade`/`gradeLabel` argument is
  ignored and echoed, never priced.

---

## F2 (Low) — `dryingFeePaidCents` is accumulated on the lot but never read

- Evidence: **source-verified**.
- Location: written at `src/farmbench/engine/drying.ts:480-498`, carried at
  `src/farmbench/engine/crop-haul.ts:643-645`; no consumer was found.
- Why it matters: the field looks like the mechanism that would stop a second
  drying charge at sale, but nothing reads it. A field with no live caller is
  not an implemented loop, so the "a second dry pass cannot double-charge"
  guarantee rests only on the zero-points-to-zero-cost estimate, not on this
  stamp. It also grows unbounded across passes.
- Exact fix: either consume it at the elevator/settlement to offset
  `dryingFeeCents`, or remove it. If kept, assert it is monotonic and bounded.
- Positive regression: after on-farm drying to safe moisture, the elevator
  `drying_charge` line is 0 (or reduced by the already-paid amount).
- Negative regression: drying a lot that was never dried still charges the
  elevator fee once.

---

## F3 (Low) — Dryer cash update bypasses the ledger balance

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/storage.ts:1040-1043` (and the
  partial path), after the ledger postings at `:1011-1033`.
- Why it matters: `cashCents: state.finance.cashCents - totalCents` is used
  instead of `accountBalanceCents(ledger, 'cash')`. If opening cash ever drifts
  from the ledger account, the two diverge and the drying cost is misstated.
- Exact fix: set `cashCents` from the posted ledger balance, matching other
  handlers.
- Positive regression: after drying, `finance.cashCents` equals the ledger cash
  balance.
- Negative regression: an insufficient-funds request leaves both unchanged
  (`:1001-1010`).
