# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon. Runtime not re-probed.

- The mix is re-seedable each year after termination (`intercropping.ts:176`
  requires a prior termination).
- Service credit repeats only across distinct field-years (watermark).
- Guard paths fail safely: premature termination → `PRECONDITION_FAILED`
  (`intercropping.ts:451`); premature graze → residual/age guard; attempted sale
  → null price.
- Support cost is separate: seed 4,600¢/ac (`intercropping.ts:79`) versus the
  5,000¢/ac service credit plus N/weed legacy.

A 365-day run reaches terminal state. **Verdict: pass (source-verified; not re-probed).**
