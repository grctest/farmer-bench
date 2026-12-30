# 02 — Advice shaping

## Documented contract

`lat.md/information-programs.md#Advice and rumours`: `adviceObservation` pulls the reported value toward source bias with noise scaled by `1 - accuracy`, rounds to two decimals, and publishes a coarse band from published parameters only, never the realized noise draw. The prompt expects `advisorAdvice` to weight advice by standing **without exposing hidden truth**.

## What the code does

- `src/farmbench/engine/advisories.ts#advisorAdvice` (line 85) is the only consumer of `STANDING_WEIGHT`.
  - It computes `appliedPrecisionBandCents = round(25000 * weight)` (`advisories.ts:107`) and interpolates it into a single prose sentence (`advisories.ts:110-121`).
  - It returns `standingWeight`, `weightApplication: 'advice-precision-band'`, `appliedPrecisionBandCents` (`advisories.ts:130-139`).
- Live caller: `src/farmbench/tools/registry/info-advice.ts:416` in the `get_advice` handler.
  - Free path emits `lines`, `standing`, `appliedWeighting: report.standingWeight` (line 431) and `standingEffect: 'none'` (line 434).
  - Paid path re-publishes only `standing` and `appliedWeighting` (line 788), plus `standingEffect: 'none'` (line 799).
  - Neither path passes the weight into `adviceObservation` (called at `info-advice.ts:636` with `fidelityMultiplier`) or into `advisorAdvice`'s recommendation path.
- `AdviceObservation` (`src/farmbench/engine/info-network.ts:412`, built by `adviceObservation` at `:432`) has no standing/weight input.

## Findings

1. The weight is **not applied to any numeric advice field**. It changes only the prose sentence "cash-guidance precision band ±…" (free path) and the echoed `appliedWeighting` scalar.
2. `appliedPrecisionBandCents` and `weightApplication` are not themselves in the `get_advice` JSON payload (free keys are `advice`, `lines`, `standing`, `appliedWeighting`, …); a machine caller must parse English text to read the scaled number.
3. The paid path publishes `appliedWeighting` without the scaled term it describes, so the paid payload shows a multiplier with no visible target.

## Runtime evidence

`runtime-probed` (`probes/probe-standing-advice.seed1.out`): free `get_advice` under good standing returns `appliedWeighting: 1` and the line "Standing is good (weight 1.00; cash-guidance precision band ±25000c)…". Under the synthetic watch/poor states the same call returns `1.25` / `±31250c` and `1.5` / `±37500c`. Nothing else in the advice payload changes.

`runtime-probed` (`probes/probe-weighting-effect.seed1.out`): the paid `crop_consultant` price read returns an identical `observation` object (`value: 556.7`, `errorBand: 144.75`, `accuracy: 0.86`, `bias: 0.12`) at `standing: good, appliedWeighting: 1` and at `standing: poor, appliedWeighting: 1.5`.

## Fix

Feed the standing weight into the observation fidelity/error-band term in `src/farmbench/tools/registry/info-advice.ts` before `adviceObservation` (e.g. divide `fidelityMultiplier` by `report.standingWeight` so lower trust widens the published band), and publish `appliedPrecisionBandCents` in both payloads. See `findings-and-fixes.md` F1 and F4.
