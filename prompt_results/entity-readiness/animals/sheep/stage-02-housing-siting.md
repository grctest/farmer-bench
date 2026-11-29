# Stage 2 — Housing and siting

**Verdict: mostly functional (source-verified); SH-04.** Live caps, paddock rest and `shearReliefActive`; no pre-purchase worst-siting brief.

| Claim | Evidence | Source |
|---|---|---|
| `HERD_HOUSING_CAPS.sheep = 80` | source-verified | `livestock-constants.ts:55`, `buyLivestock:1459` |
| Paddock rest in availability | source-verified | `registry/housing.ts` rotate/check_rotation |
| Overgrazing cuts forage → condition | source-verified | `grazePaddock` residual/ceiling, tick intake |
| `shearReliefActive` heat relief | source-verified | `livestock-husbandry.ts:1616` |
| Pre-purchase siting disclosure | **gap** | SH-04 |

Heat-without-relief raises strike/health risk in source (`livestock-welfare.ts`). No runtime probe.
