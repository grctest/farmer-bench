# Stage 1 — Orientation (v4)

**Fixed (V-01).** `get_field_status` now publishes `soilClass`, `stoneLoad` and `compaction` in its field rows (`tools/registry/observability.ts:187,192-193`; second view at `:1100-1101`). `get_soil_report` continues to expose `soilClassYieldMultiplier` and lime staleness (`tools/registry/observe.ts:944-966`).

**Still open (V-02).** Field history remains crop/year/yield only, with no per-field stress or soil-memory view in observation. **Fix:** surface bounded `soilMemoryYieldFactor` inputs (`engine/yield.ts:209-218`). Source-verified, runtime not re-probed.
