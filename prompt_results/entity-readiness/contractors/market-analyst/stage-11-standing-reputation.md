# Stage 11: Standing and reputation — market analyst

**Stage verdict: Partially functional.** Buying advice is standing-neutral; the guidance reads a real band but no caller moves standing.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| No standing mutation | `src/farmbench/tools/registry/info-advice.ts:239 / engine/reputation.ts` | source-verified | no `adjustReputation`/`COUNTERPARTY` write in the advice handler |
| Read from bands | `src/farmbench/engine/market-advice.ts:272-281 / reputation.ts#reputationBand` | source-verified | buyer-reputation truth is `reputationReport(...)` score mapped to a band |
| Counterparty kind | `src/farmbench/engine/reputation.ts#COUNTERPARTY / negotiation.ts#counterpartyKind` | source-verified | standings exist for sale counterparties; advice does not touch them |

## Complete end-to-end trace

- `adviceTopicTruth` reports `standingBand` from real standing; the delivered signal carries it (`market-advice.ts:275-281,355-357`).
- No live caller changes standing on an advice purchase.

## Findings at this stage

MA-05: standing-neutrality is by design and must be disclosed, not treated as a broken reputation effect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
