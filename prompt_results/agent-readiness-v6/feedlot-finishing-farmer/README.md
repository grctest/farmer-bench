# 103 — Feedlot finishing farmer (bought-in feeders only)

Audit method: source-first read/grep only (no bash, tests, or providers). Runtime **not re-probed**; every material claim is labelled.

- Persona (recorded, not executed): seed `7`, single baseline ruleset (README: one ruleset only), standard opening state, 365-day horizon (one finishing cycle; multi-year noted where relevant).
- Evidence class key: **source-verified** = traced in current `src/`; **committed-artifact** = README/CHANGELOG prose; **runtime-probed** = none in this audit; **historical** = prompt notes.

## Verdict

| Axis | Verdict |
|---|---|
| Technical | **Partially functional — not fully.** Buy→feed→gain→sale loop is live (stages 1–4), but stage 5 fails: feedlot can breed/wean for a premium (F103-01, High). |
| Economic | **Not established.** No fixed-seed 365-day runtime was run; catalog purchase price is 120000¢/head (`catalog/data/animals/animals.json:75`, source-verified) and the committed reference driver is unprofitable on seeds 1–3 (README, committed-artifact). Strategy profitability is unproven, not disproven. |

## Index

- [01 Feeder identity](01-feeder-identity.md) — Pass
- [02 Gain math](02-gain-math.md) — Pass with Low drift (F103-02)
- [03 Ration discipline](03-ration-discipline.md) — Pass
- [04 Sale gates](04-sale-gates.md) — Pass
- [05 No calving branch](05-no-calving-branch.md) — **Fail (F103-01, High)**
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Top findings

1. **F103-01 (High)** — `breedable('feedlot')==='cow'`, `breedingSpeciesForHerd('feedlot')==='cow'`, `herdBreedingSpecies('feedlot')==='cow'`; plus immediate wean-premium eligibility at purchase. No `FEEDLOT_NOT_BREEDABLE` guard.
2. **F103-02 (Low)** — Weight-varying `feedConversionAtWeight` is a readout/pricing helper, not the tick gain authority (tick uses flat calibrated FCR 6 capped by `dailyGainCeilingKg`).

Resolved items from the prompt notes (feeder defaults, `FEEDLOT_PURCHASE_WEIGHT_KG=380`, single `livestockSaleGate`, `removeHeadAndValue` cap) were re-verified present and are **not** re-reported as open.
