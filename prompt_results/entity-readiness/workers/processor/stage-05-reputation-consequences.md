# Stage 5: Reputation consequences

## Claim under audit

Verify `recordWelfareReputation`, `recordCommunityReputation`, `recordViolationReputation` and `landlordReputationKey` write the right keys and a later interaction reads them.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `recordWelfareReputation` has no live caller: only its definition exists in `reputation.ts:325-338`; the writer actually reachable is `recordProcessorStanding` from `tools/registry/programs.ts:990` on an ecosystem permanence clawback. | source-verified | Documented welfare→processor write seam is absent. |
| `recordCommunityReputation` is called at `tools/registry/community.ts:1409-1414` on a filed complaint; `recordViolationReputation` at `compliance.ts:369-373,489` and `finance/compliance-night.ts:119`; `landlordReputationKey` at `scoring.ts:426`, `lease-engine.ts:1230,1499`. | source-verified | Other reputation writers have live callers. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Processor write | no public welfare action | n/a | `recordProcessorStanding(state,-hit,'ecosystem permanence clawback')` (`programs.ts:990-994`) | invoked by a tool handler, not Night | `state.reputation.counterparties['processor']` after `adjustReputation` | clawback tool returns cancellation result | cash clawback posted; standing has no NAV bucket | `tools/registry/programs.ts#...`, `reputation.ts#recordProcessorStanding` | source-verified |
| Welfare write | `recordWelfareReputation` not exposed by any tool | no registry entry | no caller | no caller | no write | no notice | none | `reputation.ts#recordWelfareReputation` | source-verified |

## Verdict

**Partially functional (consequences).** A clawback writes processor standing and later reads consume it source-verified; the documented welfare path is a dead helper. No runtime probe.

## Findings raised by this stage

### P-04 — High — `recordWelfareReputation` is a dead helper

The prompt and design name `recordWelfareReputation` as the processor reputation authority, but no tool, Night pass or handler calls it. Processor standing therefore never moves from a welfare standard met/miss.

**Fix:** Wire `recordWelfareReputation` into `animal-care.ts`/`registry-livestock-husbandry.ts` welfare readback and remove or alias `recordProcessorStanding` so there is one authority.

**Positive regression:** Send a herd with welfare ≥50 and one <50; assert processor score +1 and −1..−4 respectively.

**Negative regression:** Call the current welfare handler and assert no processor score change; test must fail.

## Regression scenarios

Positive: a clawback lowers processor score and the next `send_to_processing` quote falls. Negative: a welfare pass/fail event leaves processor score unchanged; test must fail once the fix lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
