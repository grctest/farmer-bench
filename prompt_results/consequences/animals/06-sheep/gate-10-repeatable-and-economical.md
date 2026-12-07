# Gate 10 — Repeatable and economical

Verdict: **Not verifiable** (no probe).

| Trace field | Value |
|---|---|
| Second season | annual shear keyed on `yearIndex`; second clip possible next year; flock cap 80. |
| Terminal state | not reached/probed over 365–730 days. |
| Guard paths | `WRONG_SPECIES`, `ALREADY_SHEARED`, `EMPTY_HERD` (:277-284); rotation refuses un-rested paddock (`checkRotation`:449); over-cap priced via condition/mortality (`lat.md/livestock-systems.md:95`). |
| Economic separation | wool value is inventory until sale; feed/mineral/vet are ledger costs. Full viability not verified. |
| Evidence class | **source-verified** for guards; **not verified** for repeatability/economics. |
