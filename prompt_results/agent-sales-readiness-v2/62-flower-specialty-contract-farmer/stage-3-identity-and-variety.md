# Stage 3 - Identity and variety

**Prompt question (section 3.3).** Do `specialtyIdentityGates` and `deriveIdentityRecord` rebuild variety identity from lot state so a caller-supplied variety or mark cannot pass the gate?

**Verdict: works for the rebuild, partial for the gate.** Identity is rebuilt from state and a caller variety is never applied, but the variety gate only checks that *some* non-empty variety string exists. A wrong variety is not rejected.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts B_no_contract
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts D_identity_fail
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts Q_wrong_variety
```

**Observed ledger deltas:** `D_identity_fail` posts **0c** and keeps the lot. `B_no_contract` posts **+66,800c** (100 bunches, 650c + 18c). `Q_wrong_variety` posts **+6,680c** for a lot whose persisted variety is `NOT_A_FLORIST_VARIETY` (10 x 668c).

```
B_no_contract {"sample":"OK","identityGates":{"approvedSku":true,"isolation":true,"cleanout":true,"cleanoutEvidence":"no_evidence","offType":true,"refuge":true,"audit":true,"allMet":true},"settle":"OK","payableCents":66800,"ipPremiumCentsPerBu":18,"contractsSigned":0,"documentsFiled":0,"cashDeltaCents":66800}
D_identity_fail {"settle":"IDENTITY_GATES_FAILED","failed":["approvedSku"],"enablingTool":"sample_lot","cashDeltaCents":0,"lotQuantity":100}
Q_wrong_variety {"settle":"OK","persistedVariety":"NOT_A_FLORIST_VARIETY","payableCents":6680,"cashDeltaCents":6680}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `deriveIdentityRecord` | `src/farmbench/tools/registry/markets-specialty.ts:254-360` (module-private) | `sample_lot` (`:670`) and `settle_specialty_contract` (`:1145`). |
| Variety derivation | `markets-specialty.ts:306-308` | `persistedVariety = lot.specialtyIdentity?.variety ?? field?.specialtyIdentity?.variety`; else `chain.seedLot?.productId`. |
| `varietyApproved` default | `markets-specialty.ts:323` | `lot.specialtyIdentity?.varietyApproved ?? true`, then written back to the lot/field by `sample_lot` (`:673-676`). |
| `floristVarietyRecordMet` | `src/farmbench/engine/specialty-contracts.ts:1121-1129` | Called by `specialtyIdentityGates` (`:1202`) only. Requires a non-empty `variety` and `varietyApproved !== false`. |
| `specialtyIdentityGates` | `specialty-contracts.ts:1190-1263` | `markets-specialty.ts:671` (`sample_lot`), `:1149` (settle), `market-system.ts:1599` (elevator sale gate). |
| `SpecialtyIdentityRecord` | `specialty-contracts.ts:1152-1171` | Persisted on `InventoryLotState`, `FieldState` and `ScheduledItemState` through module augmentation (`:54-70`). |
| `specialtyIdentityFailures` | `specialty-contracts.ts:1265-1271` | `markets-specialty.ts:685`, `:1157`. |

## What works

- Every gate input is rebuilt from state: the seed chain (`seedChainForLot`, `:212`), field identity, sprayer cleanout records (`hygieneFor`), bin-prep stamps, seed purity, refuge acres and the stewardship audit. A caller cannot inject `offTypePct`, `isolationDistanceM`, `cleanoutHoursLogged`, `passedSpec` or `ipPremiumCentsPerBu` - the handler echoes them as `ignoredArgs` (`:1360-1374`) and the dispatcher schema rejects undeclared ones.
- A caller-supplied `variety` never reaches the gate: it is not in the published settle schema, so `settle_specialty_contract` with `variety` fails at validation (`must NOT have additional properties`) before the handler runs. The handler's own echo of `variety` is therefore unreachable code.
- Absent variety evidence fails closed: `D_identity_fail` returns `IDENTITY_GATES_FAILED` with `failed: ["approvedSku"]` and names `sample_lot`, posting nothing.

## What is broken or missing

- **The variety gate is existence-only.** `floristVarietyRecordMet` has no approved-variety list to compare against; the programme terms carry none. Any non-empty string passes, and `Q_wrong_variety` settles 6,680c with `NOT_A_FLORIST_VARIETY`. The prompt's "wrong variety identity" scenario is therefore *not* rejected - only an empty one is. See FB-04.
- **`varietyApproved` can only be true.** No tool or engine writer sets it false; `sample_lot` writes `true` when it is absent. The `varietyApproved !== false` half of the gate is unfalsifiable. See FB-04.
- **A seed SKU id counts as a "named variety".** With no persisted variety, `deriveIdentityRecord` falls back to `chain.seedLot?.productId` (`:308`), so a seed product id satisfies "named-variety bunch". See FB-04.
- **`cleanoutEvidence` is a string inside a boolean gate record.** `SpecialtyIdentityGates.cleanoutEvidence` is typed `CleanoutEvidenceState` (`'met' | 'short' | 'no_evidence'`), and `allMet` is `Object.values(gates).every(Boolean)` (`specialty-contracts.ts:1262`) - every non-empty string is truthy. `B_no_contract` prints `cleanoutEvidence: "no_evidence"` alongside `allMet: true`, and `specialtyIdentityFailures` can never list it. The separate boolean `cleanout` gate happens to cover the programmes that require `cleanout_log`, but the record is type-lying and the failures list is incomplete. See FB-11.
- **No field-level cross-check of the persisted sample.** `sample_lot` writes the identity it derived back to the lot and field, and settlement then re-derives it - so the persisted record is not evidence of anything beyond the current state. That is safe, but it means `sampleId`/`sampledYearIndex`/`sampledDay` are decorative.

## How to fix

1. Add `approvedVarietyIds` (or a variety-catalog reference) to `SpecialtyProgrammeTerms` and make `floristVarietyRecordMet` require membership; reject an unknown variety with `VARIETY_NOT_APPROVED` naming the planting/variety tool. Register the current flower varieties from `src/farmbench/catalog/data/varieties/varieties.json`.
2. Remove `varietyApproved` from the gate unless a writer can set it from state (e.g. a rejected variety certificate), or derive it from that writer.
3. Split `SpecialtyIdentityGates` into boolean gates plus a separate `cleanoutEvidence` field, or type the evidence as a boolean `cleanoutMet`; make `specialtyIdentityFailures` report the evidence state.
4. Prefer the persisted planting variety id over the seed product id in `deriveIdentityRecord`.
