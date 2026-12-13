# Stage 6 - Flag effect

Verdict: **partial**. `knowledgeFlagReduction` has exactly one live consumer:
advice fidelity. No risk gate, work order or settlement reads the flags.

## What the stage promises

`knowledgeFlagReduction` should change a real risk rate or decision, not be
export-only.

## What the code does

- `src/farmbench/engine/info-network.ts#knowledgeFlagReduction` (652-658) maps
  the five flag ids to 0.05-0.25 reductions.
- `adjustedRiskRate` (661-672) applies them multiplicatively to a base rate.
  Its only internal caller is
  `src/farmbench/tools/registry/info-advice.ts:566`:
  `adjustedRiskRate(1, info.knowledgeFlags ?? [])` inside the
  `fidelityMultiplier` of `get_advice`.
- `info.knowledgeFlags` is otherwise only read for publication:
  `src/farmbench/tools/registry/info-advice.ts:701` (persisted back) and
  `src/farmbench/tools/registry/info-economy.ts:149` (snapshot).
- A grep for the flag ids themselves (`resistance_management_workshop`,
  `grain_rescue_training`, `pesticide_licence`, `cdl_renewal`,
  `financial_management_course`) finds no consumer outside
  `info-network.ts`.

## What works

- The helper is not dead: a held flag genuinely narrows the advice error band
  and noise scale, and the fidelity is echoed as `observationFidelity`
  (info-advice.ts:772).
- The source comment is honest: "its live consumer is advice fidelity only"
  (info-network.ts:660).

## What is missing

- No work-order gate, pest/disease risk, harvest-rescue rate, payroll or
  insurance decision consults a flag. `attend_event`'s description ("grants a
  permanent knowledge flag that reduces the relevant risk rate",
  info-events.ts:32) promises more than the engine implements - the only "risk
  rate" is the advice precision multiplier (finding RR-01).
- An agent spending 4 owner hours and 9,000 cents on a pesticide licence gets
  no effect on pesticide handling or compliance; only advice bands shrink by
  10%.

Runtime: **not re-probed**.
