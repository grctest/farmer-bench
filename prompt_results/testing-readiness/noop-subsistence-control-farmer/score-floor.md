# Score floor

`lat.md/scoring.md#NAV and outcomes` requires both holding and forced-liquidation bases so snapshots, drivers and leaderboards cannot disagree; `lat.md/design-decisions.md#Gameability resistance` pins dual-basis scoring; `lat.md/validity-evidence.md#Baselines` and `lat.md/runner-scripts.md#Scripted farm driver` describe the reference year as reproducibility evidence, not a profitability claim.

## Intent and traced reality

| Symbol | Location |
|---|---|
| `computeNav` (holding) | `src/farmbench/engine/scoring.ts:306` |
| `forcedLiquidationNav` / `FORCED_LIQUIDATION_HAIRCUTS` | `src/farmbench/engine/scoring.ts:402`, `:326` |
| `SCORING_POLICY_HASH` | `src/farmbench/engine/scoring.ts:375` |
| `scoreFarmRun` (both bases always returned; terminal basis by outcome) | `src/farmbench/engine/scoring.ts:420`, `:442-453` |
| `navSnapshot` basis rule | `src/farmbench/engine/facade.ts:295-305` |
| Reference fixture | `docs/reference/scripted-year-baseline.json` (opening 27,486,000¢; seeds 1/2/3 profit −5,549,834 / −5,007,120 / −4,858,164¢) |
| Drift gate | `scripts/check-reference-year.ts:28-59` |

`scripts/check-reference-year.ts` compares hash, `profitable`, `outcome` and four numeric fields against a fresh run but has **no `profitCents > 0` floor** (`:40` only checks that recorded and computed `profitable` agree). This matches `agent-readiness/implementation-status.md#Remaining work...` and v2's repeated "no profitability floor" finding.

## Observed results (seed 1)

| Measure | Value |
|---|---|
| Opening NAV (holding / forced) | 26,586,000¢ / 20,625,100¢ |
| Terminal NAV (holding / forced) | 21,167,345¢ / 15,208,245¢ |
| `navSnapshot` | 21,167,345¢, basis `holding` |
| `scoreFarmRun` | `outcome: 'completed'`, `profitCents: -5,418,655`, `profitable: false`, terminal basis = holding |
| Reproducibility | CLI run, parity dispatcher loop, manual reflect/sleep loop and `runDispatcherNoopYears` all returned the same final hash `cd1df70b0…5def44` and NAV 21,167,345¢ |

The score is reproducible in-tree and **not** accidentally positive; the dual-basis rule and basis selection are consistent between snapshots and scoring.

### Comparability impact (scope guardrail)

The committed baseline no longer matches the current tree. `bun run reference:check` failed on all three seeds:

- `finalHash` drift for seeds 1/2/3;
- `openingNavCents` drift: recorded 27,486,000 vs measured 26,586,000 (−900,000¢);
- `terminalNavCents` drift: 21,936,166→20,951,406, 22,478,880→21,485,675, 22,627,836→21,657,222;
- `profitCents` drift: −5,549,834→−5,634,594, −5,007,120→−5,100,325, −4,858,164→−4,928,778.

`bun run golden` also failed: expected catalog hash `8f13b800c17022981315684ece586cbd52cdaa182c31f758dbe9dfc1e03af28c`, received `5fac0be53feac1326208066db98b0875ea49e935fe3d408ece2bf6bf0074ced0`, and the 1,460-phase no-op replay hash test failed. The fixture was **not** regenerated (prompt §5).

The current scripted driver **does** dry and deliver its grain: `src/farmbench/runner/scripted.ts:571` (`manage_storage dry_batch`) and `:590-594` (`sell_spot` with `scheduleHaul: true`); a fresh `runScriptedFarmYear('1')` reported `harvestedCropLots: 1`, `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439,926`. This contradicts `agent-readiness-v2/README.md:21` and `crops-only-farmer/stage-7-profit.md`, which claim the fix is absent and revenue is zero — those v2 statements are stale relative to the current tree. The v2 no-op figure (NAV 22,067,345¢) is likewise stale by exactly the 900,000¢ opening-NAV delta, though the v2 no-op *profit* (−5,418,655¢) still matches.

**Impact:** every scenario in `agent-readiness-v2/` that used the committed baseline or v2 no-op NAV as a reference point is now off by at least the 900,000¢ opening-NAV change; cross-scenario "destroys ~$X more than no-op" comparisons remain directionally valid only when recomputed against the current tree.

## Classification: **Partial**

Scoring itself is guarded and reproducible. The score-floor *control* is unguarded at the comparability layer: stale golden/reference fixtures make the committed reference unusable, and the gate enforces no profitability floor.
