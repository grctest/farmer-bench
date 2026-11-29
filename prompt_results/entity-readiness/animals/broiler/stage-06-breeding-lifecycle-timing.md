# Stage 6 — Breeding and lifecycle timing

**Verdict: fully functional (source-verified).** Incubator → 21-day hatch → chicks → 63-day grow-out to ~3.5 kg; second batch can start immediately.

| Claim | Evidence | Source |
|---|---|---|
| 21-day hatchery seam | source-verified | `poultry.ts:23,212`, `setIncubatorEggs`/`advanceHatcheryNight`/`placeChicks` |
| 3.5 kg near day 63 | source-verified | `livestock-growth.ts:51-62`, `weightAtAgeKg` |
| Phase gain penalty | source-verified | `livestock-ration.ts:112-127`, `evaluateRation` |
| Fits 365-day horizon; reusable | source-verified (arithmetic) | 21+63 ≈ 84 d; `manage_poultry` reusable |

Too-early sale forfeits live weight (`live_sale_only`); too-late burns feed at worsening FCR. No runtime probe.
