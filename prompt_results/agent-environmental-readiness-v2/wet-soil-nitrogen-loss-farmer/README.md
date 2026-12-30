# Prompt: The wet-soil nitrogen loss farmer

End-to-end agentic-readiness audit for `prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md`, re-derived on 2026-12-28 from the current `src/` tree with fixed-seed dispatcher probes (`--seed 1`, plus seeds 2/3/5/7/10 for the loss-year range).

## Verdict

**Not end-to-end ready (partially working).** Nitrogen mineralisation is live, observable, and mass-conserving, and the soil update now scales on quarter-day ticks. The rainfall-driven loss half of the lens is effectively inert on the shipped farm: across six seeds (including a 1,226 mm wet year) denitrification peaked at `0.07 kg/ha` and leaching at `8.8 kg/ha`; on seed 1 (neutral regime, 967 mm of realised field rain) denitrification was `0` and leaching `2.1 kg/ha` for the whole year. Formal N application is also split-brained: the zoned commit writes `field.zoneSoils` while every field read and the field-level crop N uptake read `field.soil`, so a completed 4,000 lb fertiliser pass left `get_field_status`/`get_nitrogen_balance` unchanged. The default farm owns no `fertilize`-capable machine and the auto-bind path cannot pair a tractor-mounted spreader, so the happy-path `fertilise_field` queues a stranded order.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Cited source symbols | 5/5 present and used | source-verified |
| Seed-1 365-day N soil budget | mineralised 691 kg/ha, denitrified 0, leached 2.1 kg/ha (3.9 with tile) | runtime-probed |
| Seeds 1/2/3/5/7/10 | denitrification 0 in five seeds, 0.07 kg/ha in seed 3; leaching 0 except seed 1 (2.1) and seed 3 (8.8; 11.3 with tile) | runtime-probed |
| Fertilise 100 lb/ac × 40 ac (zoned field) | zoneSoils nitrate 55 → 130.1; `field.soil` nitrate 55 → 55; inventory 100,000 → 99,800 lb (expected 96,000) | runtime-probed |
| `get_field_status` orientation | total N + WFPS only; no nitrate/ammonium split, saturation band or soil-test status | runtime-probed |
| `get_observation` orientation | nitrate, ammonium, active organic N, WFPS, saturationBand, N process flux | runtime-probed |
| Dispatcher order lifecycle | `fertilise_field` → `QUEUED` stranded unless spreader is configured onto a tractor first | runtime-probed |
| Quarter-day flux scaling | `hours: 6` passed; mineralisation/denitrification/leaching scaled by `hoursScale`; tile respects hours | source-verified |

## Report contents

- [verification.md](verification.md) — probes, commands and raw numeric evidence
- [01-soil-n-orientation.md](01-soil-n-orientation.md) — Stage 1: soil N pool orientation
- [02-weather-mineralization.md](02-weather-mineralization.md) — Stage 2: weather-driven mineralisation
- [03-denitrification-leaching.md](03-denitrification-leaching.md) — Stage 3: wet-spring denitrification and leaching
- [04-drainage-interaction.md](04-drainage-interaction.md) — Stage 4: drainage interaction
- [05-mass-balance.md](05-mass-balance.md) — Stage 5: mass-balance reconciliation
- [06-yield-profit.md](06-yield-profit.md) — Stage 6: yield and profit
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes

## Method

- Evidence classes: `source-verified` (current source read), `runtime-probed` (fixed-seed dispatcher/engine call), `unverified` (not run).
- Probes used the public dispatcher surface (`createSession`/`invokeTool`) and the engine soil seam with per-field weather (`weatherForField`) where a full 1,460-tick dispatcher year was too slow to run inside the audit budget.
- No live model provider was invoked and no source, test, catalog, config or `lat.md/` file was modified.
