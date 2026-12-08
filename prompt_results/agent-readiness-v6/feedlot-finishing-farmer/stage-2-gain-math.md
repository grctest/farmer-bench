# Stage 2 - Gain math

`feedConversionAtWeight` and `dailyGainCeilingKg` should drive real liveweight, so a poor ration lowers sale weight rather than only raising a notice.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Both helpers exported from `src/farmbench/engine/livestock-growth.ts:180,194`. |
| Reachable | pass | Called each tick via `advanceHerdDetail` -> `advanceAnimalsGrowth` (`livestock-tick.ts:1870-1895`; `livestock-detail-tick.ts:394-399`). |
| Executed | pass | `advanceAnimalsGrowth` mutates `animal.weightKg` by `min(ceiling*0.25*feedShare*epd, headroom)` (`livestock-cohorts.ts:679-687`). |
| Effective | partial | `dailyGainCeilingKg` really caps gain. `feedConversionAtWeight` is **not** in the gain equation; it appears only in readouts (`markets.ts:1550`, `animal-care.ts:1391`, `tools/livestock/registry-livestock-depth.ts:621`). A high-FCR animal gains the same as a low-FCR animal at the same `feedShare`. |
| Observable | pass | FCR and daily gain reported by `speciesStageReport` (`livestock-growth.ts:357-365`). |
| Settled | pass | Weight persists on the animal and aggregates to herd `avgWeightKg`, which feeds sale value and NAV. |
| Repeatable | pass | Per-tick deterministic step. |

## Full trace

- Public tool / action: livestock feeding / tick.
- Handler: `advanceHerdDetail` (`livestock-detail-tick.ts:394`).
- Engine mutation: `advanceAnimalsGrowth` (`livestock-cohorts.ts:655-689`).
- Scheduler / Night caller: `livestock-tick.ts:1870-1895` computes `feedShare = min(1, usableFeed/need)` and passes it.
- Persisted state / invariants: `AnimalState.weightKg`, `ageDays`; herd `avgWeightKg`.
- Observation / alert: FCR/daily-gain readouts.
- Ledger / NAV: weight drives herd value and sale proceeds.
- Source symbol: `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth`, `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`, `#dailyGainCeilingKg`.
- Evidence class: source-verified.

## Notes

- `feedShare` is a fraction of feed need met, so feed quantity does limit gain (`livestock-tick.ts:1887-1894`). The finding (F103-N1) is narrower: the species/weight-specific FCR number itself is never consumed by the gain path.
- Gain is floored at 0 (`Math.max(0, gain)`, `livestock-cohorts.ts:686`), so a starving animal holds weight rather than losing it. This is a design note, not a defect, but it means a poor ration shows up as slower gain only.
