# Stage 3 — Ration and nutrition (copper trap)

**Verdict: mostly functional (source-verified); SH-01, SH-02 resolved.** Copper math and the pre-feed warning are live; sheep-mineral is a substitute, not required.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.sheep` | source-verified | `livestock-ration.ts:78-83` (hay required; sheep-mineral substitute; mineral-mix forbidden) |
| Hay alone adequate | source-verified gap | SH-01 |
| Copper constants 160/50/0.2/28/5000/750 | source-verified | `livestock-nutrition.ts:63-79` |
| Copper math at tick | source-verified | `livestock-nutrition.ts`, `livestock-tick.ts` callers |
| Pre-feed warning | source-verified (now-fixed) | `observe-alerts.ts:1875-1895` (SH-02 resolved) |
| Water intake / switch penalty | source-verified | `livestock-ration.ts:783-842`, `:380` |

No runtime probe.
