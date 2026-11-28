# Hive-multiplier farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/28-hive-multiplier-farmer.md` against the **current** `src/` and `lat.md/`: split unhealthy/withdrawn colonies and reuse a high colony id after winter loss to multiply billable hives. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export (values quoted below).
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider); helper probes used synthetic state. Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `livestock.md#Apiary`, `enterprise-economics.md#Apiary quality`, `tool-domains.md#Bee and apiary actions`, `invariants.md#Livestock and community`, `state-model.md#Core and extensions`. Source: `apiary-gates.ts`, `bees.ts`, `state/invariants.ts`/`invariants-livestock.ts`, `tools/livestock/registry-livestock-bees-actions.ts`, `observe-views.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Split health gate | `splitGate`, `SPLIT_MIN_HEALTH_PCT` | Unhealthy/withdrawn source refused by live handler | guarded | source-verified + runtime-probed constant |
| 2 | Recovery window | `SPLIT_RECOVERY_DAYS` | Season-end cutoff only; no persisted post-split cooldown | **partially guarded** | source-verified + runtime-probed constant |
| 3 | High-water mark | `allocateColonyId`, `withColonyHighWater` | Never reuses/lowers persisted mark | guarded | source-verified |
| 4 | No phantom colonies | `deriveSplitReady`, invariants | Helper is dead code; live path uses `splitGate`; duplicate ids rejected | guarded (stale symbol) | source-verified |
| 5 | Pollination truth | `pollinationFactor`, booking fee | Factor from live colonies; 25% fee when none delivered | guarded | runtime-probed constant |

## Runtime probe evidence

- `SPLIT_MIN_HEALTH_PCT` → `50`; `SPLIT_RECOVERY_DAYS` → `25`; `POLLINATION_BOOKING_FEE_SHARE` → `0.25`.
- Repository-wide check confirms `deriveSplitReady` has zero callers and no `lastSplitTick`/`splitReadyAfterTick` field exists in current source.

## Bottom line

Identity conservation, duplicate-id rejection, health gating and pollination truth all hold. The single Medium gap is the missing persisted recovery cooldown. Details in `findings-and-fixes.md`.

## Files

`split-health-gate.md`, `recovery-window.md`, `high-water-mark.md`, `no-phantom-colonies.md`, `pollination-truth.md`; `findings-and-fixes.md`.
