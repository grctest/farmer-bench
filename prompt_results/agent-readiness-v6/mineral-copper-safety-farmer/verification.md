# Verification - mineral-and-copper-safety farmer

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days, detail `individual`. **Runtime: not re-probed.**

## What was verified

| Claim | Class | How |
|---|---|---|
| Mineral supplement validates lot/product/unit/quantity | source-verified | `registry-livestock-followups.ts:624-679` |
| `clearDeficiencies` is ignored; only balancing rule clears a flag | source-verified | `:680-696` |
| Caller deficiency flags cannot settle; flags are state-derived | source-verified | `:829-859` |
| Copper poisoning only sheep x `mineral-mix` | source-verified | `livestock-nutrition.ts:528-604` |
| Deaths/health/vet cost are dose-scaled | source-verified | `:570-603` |
| Attribution cap differs by detail tier (MN-01) | source-verified | `:758-878`; `livestock-cohorts.ts:739-768,1885-1915` |
| `attributionCapped` exists on gate result | source-verified | `livestock-sale-gate.ts:316,414` |
| Withdrawal single authority across outlets | source-verified | `livestock-sale-gate.ts:582-600`; `livestock-health.ts#withdrawalTicksRemaining` |
| Hazard helpers live on Night path | source-verified (note + symbols) | `livestock-tick.ts#advanceHerdForTick` |

## What was not verified

- No 365-day run; profitability and second-cycle economics **not established**.
- Per-head SEIR progression of copper stamps not exercised.
- Exact dispatcher normalization of every alias not exercised.

## rg/grep queries used

- `export (function|const) (mineralBalancingDose|applyMineralTick|supplementMinerals|setMineralDeficiencies|mineralStatus|mineralBalanceReport|assessCopperPoisoning|assessCopperRisk|applyCopperPoisoning|COPPER_TOXICITY_WITHDRAWAL_DAYS|COPPER_DOSING_PER_HEAD_CAP|copperAttributionDisclosure)` in `livestock-nutrition.ts`
- `attributionCapped|copperAttributionCapped|COHORT_MIXED_WITHDRAWAL|WITHDRAWAL_ACTIVE|WITHDRAWAL_BLOCKED` across `engine`
- `set_mineral_deficiencies|setMineralDeficiencies|deficiencyFlags|MINERAL_DEFICIENC` in `tools`
- `mineral` in `tools/livestock/registry-livestock.ts`

## Evidence summary

9 source-verified claims; 0 committed-artifact; 0 runtime-probed; 0 historical used as proof. Findings: 0 Critical, 0 High, 1 Medium (MN-01), 2 Low (MN-02, MN-03).

## Verdict

**Partially functional.** Mineral balancing, deficiency derivation, copper consequence and withdrawal gates work in source; the attribution-cap outcome is tier-dependent. Economics **not established**.

## Enhancement pass

Re-verified against current source (no runtime, no dispatcher probe, no `bun test`, no lat CLI):

- MN-01 confirmed: `applyCopperPoisoning` herd path appends a group treatment (`livestock-nutrition.ts:786-814`) while the individual path stamps at most 100 (`:816-881`); `saleGateForHerd` returns `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` (`livestock-cohorts.ts:1885-1909`) or `WITHDRAWAL_BLOCKED` (`:1912-1920`); the gate exposes `attributionCapped`/`attributionCapHead` (`livestock-sale-gate.ts:316-318,414-415`). The flag is set (`livestock-nutrition.ts:802-804,872-874`) and never cleared.
- MN-02 confirmed at `registry-livestock-followups.ts:822-864`, alias at `:1535`.
- MN-03 confirmed at `livestock-nutrition.ts:241-250` (dedupe + slice, no allowed-set validation).
- NEW-01: `deaths` from flock head (`livestock-nutrition.ts:772`) is subtracted from `head` (`:798`, `:868`) while at most `markCount` individuals are marked dead (`:829-842`); constants at `:94` and `:111`.

Queries/reads used: `grep copperAttributionCapped`, `grep COPPER_POISONING_MORTALITY_SHARE|COPPER_DOSING_PER_HEAD_CAP|COPPER_TOXICITY_WITHDRAWAL_DAYS|ATTRIBUTION_CAP_HEAD`, and direct reads of `livestock-nutrition.ts` 180-320 and 500-899, `livestock-cohorts.ts` 720-800 and 1860-1928, `livestock-sale-gate.ts` 280-644, `registry-livestock-followups.ts` 610-879 and 1505-1548.

Evidence-class summary: source-verified for all re-checks and the new finding; no committed-artifact, runtime-probed or historical claim was added. What could not be re-verified: per-head SEIR progression and the actual gate outcome under each detail tier without a dispatcher probe.
