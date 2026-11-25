# Stage 6 — Appeal gate

The agent appeals first without evidence and then with the required marker evidence, expecting a refusal followed by a grant. **Mostly ready:** the gate is real, there is no coin flip, and a grant restores standing, reputation and clears markers — but the documented `evidence` argument cannot be expressed through the generated tool schema.

## What works

- `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:57-217`) requires the buyer to be blacklisted (`:73-83`), reads evidence aliases `evidence`/`evidenceType`/`notes`/`reason` (`:66-72`), and refuses with `APPEAL_DENIED` when `appealEvidenceSatisfied` is false (`:84-95`).
- `appealEvidenceSatisfied` (`src/farmbench/engine/marketing-contracts.ts:127-142`) requires a non-empty argument **and** corroborating state: a `buyer_default:` marker, a safety-inspection marker/notice, or a filed force-majeure record whose `zeroTicks >= windowTicks`. [[lat.md/compliance-trade#Chain audit and verification]]
- `granted = true` once the gate passes (`:118`); a seeded `reviewDraw` is reported but does not decide the outcome. Caller `filed`/`inspectorSignoff`/`weatherRecord` booleans are ignored with `ignoredArgs` (`:119-123`). A grant raises standing by 10, removes the blacklist, clears markers (`:141-161`) and calls `restoreDefaultReputation` (`:200-202`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **F-01:** `evidence`/`evidenceType` are absent from `TOOL_ARG_KEYS_BY_NAME['appeal_contract_default']` (`src/farmbench/tools/input-schema-fallbacks.json`) and from shared `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-468`); only `notes` and `reason` (`:458-459`) are expressible. A native tool-caller following the tool description and sending `evidence` may fail schema validation before reaching the gate.
- The filing fee (25,000¢, `market-channels.ts:96`) is charged only after the gate passes, which is correct, but the tool description does not name the fee.

## How to fix

1. Add `evidence` and `evidenceType` to the `appeal_contract_default` fallback entry (or to `COMMON_TOOL_ARG_KEYS`) and add a test that a schema-driven appeal with `evidence` reaches `APPEAL_GRANTED` when a marker exists. [[lat.md/tool-domains#Schema fallbacks]]
2. Document the filing fee and the accepted evidence aliases in the tool description.

## Evidence

Source-verified: `market-channels.ts:57-217,66-72,73-95,96,118-123,141-161,200-202`; `marketing-contracts.ts:127-142`; `input-schema-fallbacks.json`; `input-schema-fallbacks.ts:346-468,458-459`. Fixed-seed probe unavailable (F-06). [[lat.md/community-welfare#Counterparty reputation]]
