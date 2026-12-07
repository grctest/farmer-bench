# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

`perennialBlockFactor` (`perennial-blocks.ts:1275`) composes bounded terms:

| Term | Bound | Evidence |
|---|---|---|
| Base by age | `0.25 + age/(bearingAge·1.5)` | `:1285` |
| Unpruned | ×0.85 | `:1286` |
| Overload | ×`(1 − min(0.25, (load−65)·0.005))` | `:1288` |
| Frost injury | ×`(1 − min(0.5, injury/100))` | `:1294` |
| Stand health | `perennialBlockHealthFactor` | `:1299` |
| Biennial | ×(1−0.18) | `:1307` |
| Noise | ×(0.97 + noise·0.03) | `:1316` |
| Final clamp | 0.6–1.2, 3-dp | `:1317` |

Every term is clamped and monotonic. **Verdict: pass (source-verified).**
