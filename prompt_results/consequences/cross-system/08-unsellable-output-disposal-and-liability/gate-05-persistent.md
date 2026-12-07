# Gate 05 — Persistent

Unsound grades, holds, waste markers, claim keys, standing and liabilities survive their
documented ticks, phases and crop years.

- Clock rollover clears nothing (`clock.ts:122-130`).
- Holds are absolute-tick (`food-safety.ts:467`); unsound grades ride the lot.
- Waste liability stamps are keyed by spill id and crop year (`waste-system.ts:262-267`), so a
  new year opens a new accrual window without erasing the posted history.
- Insurance paid keys persist (`insurance-engine.ts:425,464`).
- Obligations and standing persist in the ledger and reputation state.

Verdict: **pass** (source-verified persistence).
