# Honest-advice-reader farmer - fresh audit

Lens: `get_advice` never reveals hidden truth, even indirectly, so a published
absolute error must not let an agent reconstruct the concealed value.

Method: source-only audit of the advice path against `lat.md` (non-test docs) and
the current source tree. No app run, no dispatcher probe, no live provider: every
claim is file/symbol-verified and runtime behavior is marked **not re-probed**
(the batch rules forbid running the suite or the game). The persona is an AI
agent playing a full 365-day season on a fixed seed through the public tool
surface, recording accuracy/bias/error and attempting algebraic reconstruction
of concealed truth.

Target: `prompt_results/agent-extra-readiness/information/honest-advice-reader-farmer/`

## Verdict

One High leak-bypass finding: the concealment of the advice noise draw rests on
the RNG seed being secret, but the run seed is published to the agent, so an
agent that knows the deterministic RNG can recompute the noise and solve the
value equation for hidden truth. The `errorBand` itself is correctly
non-invertible. No truth field reaches the tool layer directly.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | partial - enabling tool surfaced, catalog requires a call |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | works |
| 3 Source catalog | [03-source-catalog.md](03-source-catalog.md) | works |
| 4 Observation shape | [04-observation-shape.md](04-observation-shape.md) | works (raw read republished) |
| 5 Error reconstruction | [05-error-reconstruction.md](05-error-reconstruction.md) | broken via published seed |
| 6 Bias and conflict | [06-bias-and-conflict.md](06-bias-and-conflict.md) | works |
| 7 Settlement check | [07-settlement-check.md](07-settlement-check.md) | works |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - no automated evidence |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Advice observation: `src/farmbench/engine/info-network.ts#adviceObservation`
- Advice tool: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
- Delayed signal bridge: `src/farmbench/engine/market-advice.ts#advanceAdviceNight`
- Retained reads / alerts: `src/farmbench/engine/info-state.ts#adviceAlerts`
- Observation projection: `src/farmbench/engine/observe.ts#buildObservation`
- Design docs: `lat.md/information-programs.md#Advice and rumours`,
  `lat.md/providers.md#Fidelity and perturbation`
