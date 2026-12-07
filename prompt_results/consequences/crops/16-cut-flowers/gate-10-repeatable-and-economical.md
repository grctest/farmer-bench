# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon. Runtime not re-probed.

- Four cuts per year: `expectedCutsPerYear: 4` (`cut_flowers.json:6`); the stand resets after each non-final cut (`crop-completion.ts:1577`).
- Second season allowed; rotation host-group pressure applies (`crop-quality.ts:1629`).
- Guard paths fail safely: cut outside window/exhausted → `TypeError`/refusal (`crop-completion.ts:1397`); no cooler → queued, stand intact (`:1447`); cull → `QUALITY_REFUSED` (`flower-enterprise.ts:328`).
- Support cost separate: seed, 12 labour h/ac (`labor.ts:20`), cooler energy, hive.

A 365-day run reaches terminal state within the four windows. **Verdict: pass (source-verified; not re-probed).**
