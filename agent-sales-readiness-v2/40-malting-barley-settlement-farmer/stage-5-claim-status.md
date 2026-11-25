# Stage 5 — Claim status

A claim missing spec or out of band must be rejected with a reason the agent can read and a tool that can fix it. Current source returns explicit codes with spec bands and enabling tools.

## What works

- `maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:416-455`) returns `missingSpec: true`, `specsMet: null` and the reason `'malting contract requires protein, moisture and germination spec'` when any field is absent (`:421-432`), plus specific rejection reasons for protein outside 9–12.5 (`:433-439`), moisture above 13.5 (`:440-446`) and germination below 95 (`:447-453`). [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
- The live caller rejects before settlement with `MALTING_SPEC_REQUIRED`, the same readable reason, a `specBand` block, `enablingTool: 'get_specialty_terms'`, `ignoredArgs` and `settlementCents: 0` (`src/farmbench/tools/registry/markets-specialty.ts:1132-1148`); a missing spec after the persisted-report check repeats the same shape (`:1167-1183`).
- `MALTING_SPEC_REQUIRED` is a domain rejection mapped to `rejected` status (`src/farmbench/tools/tool-codes.ts`), so the agent sees a failure rather than a silent downgrade. [[lat.md/tool-domains#Tool domains#Result codes]]

## What is broken or missing for an AI agent

- The claim status helper itself is not exposed as a read tool; an agent cannot preview acceptance before invoking the settling tool. `get_malting_n_guidance` (`src/farmbench/tools/registry/observability.ts:849`) gives nitrogen guidance but not the pass/fail status.
- The `specBand` block is duplicated in the tool at two sites (`markets-specialty.ts:1140-1146,1172-1178`) rather than being sourced from `maltingContractClaimStatus` or programme terms, so a future band change can drift across three locations (`specialty-contracts.ts:433-453`, `crop-quality.ts:686-697`).
- When identity gates fail as well as spec, only one failure set is emphasized in the payload (`...(identityFailures.length > 0 ? { identityFailures, enablingTool: 'sample_lot' } : {})` at `:1180-1182`), which can hide the spec reason from the agent.

## How to fix

1. Add a `get_malting_claim_status` read tool that calls `maltingContractClaimStatus` with the lot's persisted report.
2. Generate `specBand` from a single published constant shared with the helper and `crop-quality.ts`.
3. Return both spec and identity failure lists with their own enabling tools. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## Evidence

`specialty-contracts.ts:416-455`; `markets-specialty.ts:1132-1183`; `observability.ts:849-851`; `crop-quality.ts:686-697`; `tool-codes.ts`. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
