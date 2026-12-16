# Stage 4 - Pest interaction

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `pestPressureComponents` + `fieldPestQuality` in `src/farmbench/engine/agronomy.ts` | source-verified | pass |
| Reachable | A live release on a soybean stand targets the aphid guild | source-verified (filter) | pass |
| Executed | Suppression multiplies into pest quality at settlement | source-verified (path) | pass |
| Effective | Harvested quality/yield improves vs a control field | not re-probed | unproven |
| Observable | Field decision projection shows pest/resistance state | source-verified | pass |
| Settled | No cash is minted by the release itself | source-verified | pass |

**Verdict.** Not re-probed: the suppression path is wired, but the careful-vs-control yield delta was not measured. Proposed test in `findings-and-fixes.md` BEN-L2.
