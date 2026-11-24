# Stage 2 — Cull signals (v4)

**Intended behavior (lat.md).** Cull value, dry-off timing, condition and SCC should be readable decision signals (`lat.md/livestock-systems.md#Genetics and breeding`).

**Works now.** `cullValueCents`/`defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:78,104,136`) drive `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:688-733`) and `manage_livestock sell`; caller price marks are ignored and reported in `ignoredArgs` (seed-1 cull probe showed `priceSource: "cull-value-default"`, `ignoredArgs: []`). `get_herd_status` now exposes `conditionScore` and `scc`/`mastitis` for dairy herds. Calibrated dry-off is live in the tick via `dairyDryOffDue` (`src/farmbench/engine/livestock-tick.ts:665,667,1055`).

**Broken / missing.** The cull value is computed at sale but never published in the observation/herd projection, so the agent cannot rank candidates before acting (DCR-10). `livestock-breeding.ts:239` still uses legacy `shouldDryOff(day)` (305-day cutoff) so one cull-timing view disagrees with the tick by 60 days. `replacementRate` from `livestock-genetics.ts` is still unwired (DCR-06).

**Exact fixes.** Publish `cullValueCents` per herd, replace the legacy dry-off caller with `dairyDryOffDue`, and wire `replacementRate` to a `replacement_due` alert.
