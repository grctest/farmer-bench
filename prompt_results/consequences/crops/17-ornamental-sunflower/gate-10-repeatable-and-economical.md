# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon. Runtime not re-probed.

- Three cuts/year (`sunflower_flowers.json:6`), stand resets per cut (`crop-completion.ts:1577`).
- Second season allowed with sclerotinia rotation pressure (`crop-quality.ts:1626`).
- Guard paths fail safely: out-of-window/exhausted → refusal (`crop-completion.ts:1397`); no cooler → queued (`:1447`); cull → refused (`flower-enterprise.ts:328`).
- Support cost separate: seed, 8 labour h/ac (`labor.ts:21`), hive, cooler energy.

A 365-day run reaches terminal state. **Verdict: pass (source-verified; not re-probed).**
