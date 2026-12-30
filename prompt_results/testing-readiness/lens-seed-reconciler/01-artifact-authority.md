# Profitable flags and artifact authority

Artifact-side `profitable` flags were compared with a fresh 365-day scripted season for each published seed. Evidence: `runtime-probed` (seeds 1–3) and `artifact-derived`.

## Recorded vs recomputed attempts

| Seed | Outcome (art / rec) | Opening NAV (art / rec) | Terminal NAV (art / rec) | Profit (art / rec) | `profitable` (art / rec) | Hash match |
|---|---|---|---|---|---|---|
| `1` | `completed` / `completed` | 35,110,638 / 22,178,500 | 12,064,668 / 9,068,938 | −23,045,970 / −13,109,562 | `false` / `false` | **no** |
| `2` | `completed` / `bankrupt` | 35,110,638 / 22,178,500 | 7,602,436 / −1,622,123 | −27,508,202 / −23,800,623 | `false` / `false` | **no** |
| `3` | `completed` / `completed` | 35,110,638 / 22,178,500 | 18,512,657 / 15,880,831 | −16,597,981 / −6,297,669 | `false` / `false` | **no** |

- Artifact `attempts[0..2]` (seed 1, 2, 3) all carry `profitable: false`, `harvestedCropLots: 0`, and the hashes listed in [05-terminal-hashes.md](05-terminal-hashes.md).
- Recomputed `profitCents = terminalNavCents - openingNavCents` matches `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`, line 1464: `profitCents = terminal.total - opening.total`; line 1470: `profitable: profitCents > 0`). Every recomputed season is still unprofitable (`profitCents < 1`), so `PUBLISHED_PROFITABILITY_FLOOR_CENTS` (1¢, `scripts/reference-year-common.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS`) agrees with the boolean in both directions.
- The artifact has **no per-lens `profitable` field**. Each of the 120 `lensCounterfactuals` entries has only `lens`, `seed`, `metric`, `deltaCents`, `carefulHash`, `controlHash`, `pass`, and (for 7 of them) `proxy`. Profitability is a seed-level fact (`attempts[].profitable`); the prompt's "each lens's recorded `profitable` flag" is therefore interpreted as the seed flag attached to the lens entry (`seed: "3"`).

## Verdict

The `profitable` booleans match after replay (all `false`), but the seasons they describe do not: all three required seasons opened 12,932,138¢ lower, seed 2 changed outcome to `bankrupt` (terminal NAV negative), and all three terminal hashes differ. This is an artifact-drift failure, not a profitability-flag failure.

No dispatcher tool rejection codes apply to this replay (it runs the scripted driver directly); the floor check produced no problems because `profitable` and `profitCents` agree on both sides.

