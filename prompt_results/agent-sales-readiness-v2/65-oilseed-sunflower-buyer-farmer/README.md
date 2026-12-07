# Oilseed-sunflower-buyer farmer — audit index

Narrow sales lens: oilseed `sunflower` sells in **pounds** to an oil manufacturer, while ornamental `sunflower_flowers` sells in **bunches** to a florist. The two units and outlets must not leak into each other.

- **Overall verdict: Partially functional**
- **Technical result:** the pound/bunch separation and the caller-price rejection are real and fail closed, but the oilseed **price unit** is inconsistent across outlets.
- **Economic result:** on the same pound lot the oil manufacturer and lb-declared direct channels pay about 1/30 of what the elevator/spot path pays, because a per-pound catalog price is consumed as a per-bushel market quote and then divided by the 30 lb/bu test weight.

Evidence setup (not re-probed): seed 42 (shared brief; prompt example `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was run in this audit.

## Links

- [Stage 1 — Orientation](./stage-1-orientation.md)
- [Stage 2 — Oilseed lot units](./stage-2-lot-units.md)
- [Stage 3 — Oil-manufacturer buyer](./stage-3-oil-buyer.md)
- [Stage 4 — Unit leakage guard](./stage-4-leakage-guard.md)
- [Stage 5 — Grade truth](./stage-5-grade-truth.md)
- [Stage 6 — Caller-price rejection](./stage-6-caller-price.md)
- [Stage 7 — Catalog and tool wiring](./stage-7-catalog-wiring.md)
- [Stage 8 — Settlement and evidence](./stage-8-settlement.md)
- [Findings and fixes](./findings-and-fixes.md)
- [Verification](./verification.md)

Finding counts: Critical 0 · High 1 · Medium 2 · Low 1.
