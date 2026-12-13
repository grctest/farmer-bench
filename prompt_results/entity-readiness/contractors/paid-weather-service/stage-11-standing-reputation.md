# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral.** Buying weather information never moves a band, and the free alternatives carry no hidden paid-service bonus.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No standing effect declared | `standingEffect: 'none'` in the advice result and signals |
| No seller conflict | `sellsRecommendation: false` (`info-network.ts:133`) |
| No reputation read/write in the advice or subscription path | grep of the registry and subscription modules | source-verified |
| Free alternatives are ordinary sources with no bonus | same source table, no standing fields | source-verified |
| A claimed effect would need a live caller | none exists | source-verified |

## Trace

Read/subscribe -> info state, cash. No reputation state touched.

## Notes

- PW-04 records this explicitly. Neutrality is honest; no cosmetic band was invented.
