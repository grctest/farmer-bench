# Stage 2 — Advice shaping

## Question

Does `advisorAdvice` weight advice by the published standing band without exposing hidden truth?

## Intended contract (docs)

`lat.md/engine-support.md#Advisories and evidence` (lines 13–17) states: "`src/farmbench/engine/advisories.ts#advisorAdvice` builds advice reports and `#standingRating` grades standing." `lat.md/information-programs.md#Advice and rumours` (lines 7–11) says individual advice is shaped by `adviceSource` / `adviceObservation` and that the published form omits hidden `truth`. The prompt's suspected seam is that `advisorAdvice` is never used to weight advice.

## What works

- `advisorAdvice` is a real, deterministic function: `src/farmbench/engine/advisories.ts#advisorAdvice:52-71` returns an `AdvisorReport` of two guidance lines plus cash/field count, selecting a three-level `cashBand` (`short` < −200,000, `tight` < 0, else `clear`) at `advisories.ts:28-32`.
- The *separate* advice-observation path is live and honest about fidelity: `src/farmbench/engine/info-network.ts#adviceObservation:290-317` uses the source's published `accuracy` and `bias` to compute the reported `value` (`value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, lines 302-306). `get_advice` calls it at `info-advice.ts:184`.

## What is broken or missing for an AI agent

- **`advisorAdvice` has no live caller.** A full `src/` + `scripts/` grep for `advisorAdvice` finds only its definition (`advisories.ts:52`) and a public re-export (`src/farmbench/public/engine.ts:9`). No tool, dispatcher route, night pass, or settlement path calls it. The seed-1 probe called it directly (`advisorAdviceDirect`) but observed that it is absent from every `invokeTool` result.
- **It does not weight by standing even in principle.** Its signature accepts only `{cashCents, fieldCount}` (`advisories.ts:52-55`); there is no standing-band parameter and no call to `standingRating`. The "standing-weighted advice" contract is not merely unwired — it is unrepresentable through this helper.
- **Its 3-band cash guidance is reimplemented (incorrectly) inside the tool.** `get_advice`'s free branch at `src/farmbench/tools/registry/info-advice.ts:82-89` hard-codes a binary `cashCents < 0` choice. The published `short` band (cash < −200,000, which yields the "Debt exceeds the outstanding line; prioritize repayment" line at `advisories.ts:67`) never reaches the agent because `advisorAdvice` is dead. This is a duplicate-code seam, not a delegation.

## Fix

1. In `get_advice`'s free branch (`info-advice.ts:77-91`), replace the inline string with `advisorAdvice({ cashCents: state.finance.cashCents, fieldCount: state.fields.length }).lines` so the published three-band guidance is actually delivered.
2. To satisfy the lens, extend `advisorAdvice` to accept the standing band (e.g. `advisorAdvice({ cashCents, fieldCount, standing })`) and fold it into the reported lines/weight, then call it from the paid branch too.
3. Remove or correct the `lat.md/engine-support.md#Advisories and evidence` sentence that presents `advisorAdvice` as a live builder of agent-facing advice until (1) is done.

## Evidence citations

`src/farmbench/engine/advisories.ts#advisorAdvice:52-71`, `#cashBand:28-32`; `src/farmbench/public/engine.ts:9`; `src/farmbench/tools/registry/info-advice.ts#get_advice:41-89` (free branch 77-91, paid call 184); `src/farmbench/engine/info-network.ts#adviceObservation:290-317`; `--seed 1` probe field `advisorAdviceFnLines` (2) vs `freeAdviceText` (binary string).
