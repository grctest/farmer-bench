# Stage 5 — Interaction with the enterprise — `seed-* / variety ids`

Variety traits reach yield/quality/water/pest sensitivity at settlement from persisted `effectData.varietyId`; population reaches stand density. No caller label is trusted.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `resolveVarietyTraits` reads catalog + engine traits | source-verified | PASS | src/farmbench/engine/crop-completion.ts#resolveVarietyTraits:331-370 |
| Variety yield factor scales settlement | source-verified | PASS | src/farmbench/engine/crop-completion.ts:920 |
| Drought/disease tolerances weight water/pest factors | source-verified | PASS | src/farmbench/engine/crop-completion.ts:933-934 |
| Population band consumed in settlement/readouts | source-verified | PASS | src/farmbench/engine/crop-completion.ts:904; w3-read-tools.ts:97,380 |

## Full trace

- **Public tool/action + exact schema.** `plant_field`; harvest reads.
- **Registration/availability.** As prior stages.
- **Handler.** Variety id persisted on work-order effectData; settlement resolves traits from catalog/engine.
- **Engine mutation.** Stand traits and population persisted.
- **Scheduler/Night caller.** `crop-completion.ts#applyCropWorkOrderCompletion:2361`.
- **Persisted state/invariants.** `field.cropStand`, inventory; invariants.
- **Observation/alert.** `get_field_status`, variety/population reads.
- **Ledger/NAV.** Graded lots priced from persisted quality.
- **Exact source symbols.** `crop-completion.ts:331,737,904,920,933`; `w3-read-tools.ts:97,380`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — trait effect chain source-complete; no runtime delta.
