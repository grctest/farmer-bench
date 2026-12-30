# 06 — Flag effect

**Stage question:** does `knowledgeFlagReduction` change a real risk rate or
decision, or is it export-only with no live consumer?

## Verdict

**It is live, not export-only — but the effect is narrower than the name
suggests.** `knowledgeFlagReduction` is called by `adjustedRiskRate`
(`info-network.ts:710-720`), which is called by `get_advice` when computing
`fidelityMultiplier` (`tools/registry/info-advice.ts:592-600`), which is passed
to `adviceObservation` (`info-network.ts:424-469`). That changes the published
error band and the fidelity-scaled noise of the advice read. No field risk
rate, work-order gate, or settlement price reads `adjustedRiskRate`.

## Live caller chain

```
knowledgeFlagReduction
  ← adjustedRiskRate
    ← get_advice handler (info-advice.ts:599)
      ← adviceObservation (info-advice.ts:640)
        → AdviceObservation.errorBand (published to agent)
      ← dealerEquipmentRecommendation (info-advice.ts:607)
      ← publishedForecast (info-advice.ts:646)
```

## Runtime A/B probe (seed 1, session A no flag vs session B after grain_rescue_training)

| Read | baseline errorBand | with flag errorBand | baseline value | with flag value | fidelity |
|---|---|---|---|---|---|
| `extension_bulletin` / `yield` | `0.5` | `0.25` | `-0.2` | `-0.15` | `0.76` → `0.57` (engine) |
| `extension_bulletin` / `price` (corn) | `103.75` | `82.5` | `378.97` | `401.53` | `0.76` → `0.57` (observed) |

- `knowledgeFlagReduction('grain_rescue_training') = 0.25`.
- `adjustedRiskRate(1, ['grain_rescue_training']) = 0.75`.
- `adjustedRiskRate(0.5, ['grain_rescue_training']) = 0.375`.
- `adviceObservation` applies the fidelity to both the error band and the noise
  term (`info-network.ts:440-462`), which is why the reported `value` also
  moves, not only the band.

## What is broken or missing for an AI agent

1. **No field risk rate or settlement price consumes the flag.** The only live
   consumers are the advice fidelity multiplier and the advice observation
   value. The `KnowledgeFlagReadout` labels this honestly (`appliedTerm:
   'advice-error-band'`, `appliesTo: 'advice-fidelity'`), and the tool
   description says so too — so the doc matches, but the prompt's "risk rate or
   decision" expectation is not met by a risk rate.
2. **The fidelity is clamped at `0.15`** (`MIN_ADVICE_ERROR_BAND_MULTIPLIER`,
   `info-network.ts:404`; `info-advice.ts:592-598`) and the error band is
   rounded to 0.25 buckets (`adviceObservation`, `info-network.ts:455-461`).
   Stacking flags therefore saturates: flags past the floor produce no further
   band reduction and may produce no visible rounding change.
3. **`adjustedRiskRate` is named as a risk-rate helper but is only used as a
   fidelity multiplier with base rate 1** (`info-advice.ts:599`). This is an
   internal naming trap for anyone looking for a risk consumer.
4. **The flag effect is global across sources/topics.** See 05-event-flags.

## Fixes

- If a field risk rate is intended, wire `adjustedRiskRate(baseRate, flags)`
  into the actual risk computation (e.g. pest/disease/frost rate) in the
  relevant engine module and add an A/B regression test; otherwise rename the
  helper to `knowledgeFlagFidelityMultiplier` and document that it only scales
  advice precision.
- Publish the saturation point in `KnowledgeFlagReadout` (e.g.
  `remainingReduction` after the 0.15 floor) so an agent knows when further
  events have no effect.
- Add a test asserting the band changes only for the mapped source kind, or
  update the docs to state the effect is global.

## Evidence

- `source-verified`: `info-network.ts:404`, `:424-469`, `:686-720`,
  `tools/registry/info-advice.ts:592-646`, `:826`.
- `runtime-probed`: P4 in [verification.md](verification.md).
