# Stage 6 — Breeding and lifecycle timing

**Verdict: mostly functional (source-verified); SH-03.** 240-day/BCS-2.5 gate, 147-day gestation, 1.5 litter and ram genetics are live; the brief's 150-day value is stale `doe` data.

| Claim | Evidence | Source |
|---|---|---|
| `BREEDING_WINDOWS.ewe` 240/2.5/147 | source-verified | `livestock-breeding.ts:36-45` |
| Gestation persists across boundary | source-verified | `advanceHerdGestation:233-280`, `livestock-tick.ts` |
| Litter 1.5 accumulator | source-verified | `livestock-breeding.ts:270-285` |
| Genetics ram choice | source-verified | `livestock-genetics.ts:237,258` |
| Growth 4/25/55/80 kg, 150 d, FCR 5 | source-verified | `livestock-growth.ts` |
| 150 vs 147 drift | **doc drift** | SH-03 (`REPRODUCTION_CURVES.doe = 150`) |

No runtime probe.
