# Stage 5 - Profit

Does a fixed-seed season show a real revenue difference between maintained and short-day lighting, with molt correctly suppressing output?

**Verdict: Not verifiable.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Light, molt, collect and sale tools are available. |
| Reachable | Yes | Both lighting arms are expressible. |
| Executed | No | Runtime not re-probed under the audit brief. |
| Effective | Partial | Source shows the multiplier reaches egg accrual; no revenue delta was measured. |
| Observable/recoverable | Yes | Lay multiplier, egg units, grade and inventory are published. |
| Settled/durable | Yes | Egg lots persist and are saleable. |
| Repeatable/economical | Partial | Deterministic seed path exists; no paired evidence was generated. |

## Per-stage trace

- **Tool/schema:** `manage_poultry action=light`, `action=molt`, `perform_species_chore action=collect_eggs`, egg sale tools.
- **Registration/availability:** poultry, species-husbandry and livestock sale groups.
- **Handler:** `setLayerLightProgram`, `startForcedMolt`, `layerProductionFactor`, `performSpeciesChore`.
- **Engine mutation:** light changes the multiplier; molt stamps cut it to 0.15 until recovery; collection mints graded egg lots.
- **Scheduler/Night caller:** livestock tick for accrual; labour Night pass for program advance.
- **Persisted state/invariants:** photoperiod, molt stamps, shell quality, product units, egg inventory lots.
- **Observation/alert:** egg block and poultry alerts expose both arms.
- **Ledger/NAV:** egg lots reach cash through the sale path and NAV through inventory; lighting posts nothing.
- **Source symbols:** `layerLayMultiplier`; `layerProductionFactor`; `eggChoreGrade`; `computeNav`.
- **Evidence class:** source-verified for the mechanism; runtime claim **not re-probed**.

## What works

The two lighting arms and the molt arm are expressible, the multiplier is applied to real egg accrual, and egg lots settle through inventory. A future authorized run can pair them on one seed.

## What is broken or missing

No maintained-versus-short-day paired run exists in the committed evidence, and this audit did not run one. Because lighting is free (`ENV75-M1`), a revenue comparison would also omit the cost side that should make higher light a tradeoff. No revenue delta is claimed.
