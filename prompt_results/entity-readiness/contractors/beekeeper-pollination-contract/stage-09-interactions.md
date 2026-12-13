# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Touches only apiary and field state | writes `apiaryContracts` and `apiarySeams`; no work order, machine or worker is bound | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:520-575` |
| Colonies move onto the target field | seam `fieldId` update | source-verified: `registry-apiary-contracts.ts:507-525` |
| Pollination-sensitive yield responds | harvest/completion reads the contracted colony ids for pollination | source-verified: `src/farmbench/engine/crop-completion-harvest.ts:1085,1190` |
| No work order/machine/staff capacity | no capacity or operator lookup in the accept/cancel path | source-verified: `registry-apiary-contracts.ts:212-581` |
| Bloom spray checked | `contractBloomSpray` and fallout dock | source-verified: `src/farmbench/engine/bees.ts:1700-1745` |
| Hidden state blocks a correct accept | none found: the accept path re-derives the offer and its limits | source-verified: `registry-apiary-contracts.ts:331-447` |
