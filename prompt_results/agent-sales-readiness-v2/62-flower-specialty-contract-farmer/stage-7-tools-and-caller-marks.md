# Stage 7 - Tools and caller marks

**Prompt question (section 3.7).** Are `specialtyMarketToolEntries` exposed and routed, and are forged caller identity marks rebuilt from state rather than trusted?

**Verdict: works.** All six specialty tools are registered, phase-admitted and dispatched. Caller price, grade, spec and premium marks are echoed as `ignoredArgs` and never priced; identity is rebuilt by `deriveIdentityRecord`. One caller mark is still honoured (`contaminated`) and one persisted contamination truth is not read.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts P_caller_marks
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts B_no_contract
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts H_renew_blocked
```

**Observed ledger delta:** `P_caller_marks` **+66,800c** - the same payable as a call with no marks - with every mark listed as ignored. `B_no_contract` **+66,800c** (identity from `sample_lot`). `H_renew_blocked` **0c**.

```
P_caller_marks {"settle":"OK","ignoredArgs":["priceCentsPerUnit","passedSpec","ipPremiumCentsPerBu","cleanoutHoursLogged","offTypePct","grade"],"priceCentsPerUnit":650,"ipPremiumCentsPerBu":18,"payableCents":66800,"cashDeltaCents":66800}
B_no_contract {"sample":"OK","identityGates":{"approvedSku":true,...,"allMet":true},"settle":"OK","payableCents":66800,"ipPremiumCentsPerBu":18,"contractsSigned":0,"documentsFiled":0,"cashDeltaCents":66800}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `specialtyMarketToolEntries` | `markets-specialty.ts:364-1640` | Imported at `src/farmbench/tools/registry.ts:84`, spread into `TOOL_REGISTRY` at `:171`; filtered by `availableToolsForState` (`registry.ts:1054`) on phase (M/A/E or `*`); executed by `runner/dispatcher.ts#invokeTool`. |
| Registered names | `markets-specialty.ts:368, 556, 621, 694, 761, 807` | `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`, `settle_specialty_contract`. |
| Ignored-mark loop | `markets-specialty.ts:1360-1374` | Echoes `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` when supplied. |
| Caller price / discount | `markets-specialty.ts:1252`, `:1319-1321`, `:1332-1342` | `priceCentsPerUnit` is echoed; `discountCents` is clamped and echoed when clamped; the florist branch forces discount 0. |
| `contaminated` caller mark | `markets-specialty.ts:1259-1262` | `contaminationDowngrade(gradeInput, input['contaminated'] === true)` - the only contamination input the settlement reads. |
| Persisted pest truth | `src/farmbench/engine/storage-logistics.ts:615` (`storagePestBuyerGate`) | Sole caller `src/farmbench/engine/crop-haul.ts:538` (the haul path). Not read by the specialty settlement. |
| `sample_lot` state rebuild | `markets-specialty.ts:670-676` | `deriveIdentityRecord` then `withLotIdentity`/`withFieldIdentity`. |
| Re-sign path | `markets-specialty.ts:464-480` | Returns `alreadySigned`; the requested slot is dropped (H). |

## What works

- The tools are exposed and routed: `specialtyMarketToolEntries` is part of the immutable registry, and the settle/sign/file/sample calls in the probes all execute through `invokeTool`.
- Caller `priceCentsPerUnit` does not move the price: the engine quote (650c) is used and the mark is listed (`P_caller_marks`).
- Caller `grade`, `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged` and `offTypePct` are echoed, not applied.
- Caller `variety` is rejected at the schema (`must NOT have additional properties`) instead of being silently accepted.
- `sample_lot` persists only state-derived identity, and the settlement re-derives it rather than trusting the stored booleans.

## What is broken or missing

- **`contaminated` is a caller mark that changes the grade.** Passing `contaminated: true` downgrades the grade (and therefore the price); omitting it leaves a persisted-contaminated lot at full grade. The persisted truth (`lot.pestContaminated`) is checked on the haul path only (`crop-haul.ts:538`). See FB-12.
- **The `variety` echo is unreachable.** The handler claims to echo `variety`, but the dispatcher schema rejects it first; the two layers disagree about the accepted argument surface (FB-04).
- **A re-sign silently drops `deliverySlot`.** `H_renew_blocked` requested `afternoon` and got `alreadySigned` with the contract still `morning` and no `ignoredArgs` (FB-06).
- **`reserveSlot` is a caller-driven side effect with no contract binding.** Any buyer/slot string creates a scheduled delivery and a slot counter (`:1658-1702`), independent of the signed programme or its slot.
- **No contract read or cancel tool exists** (FB-13).
- **The cooler enablement hint is wrong.** Notices say `hold_flowers`; `enabling-tool-aliases.ts:5` maps that to `hold_produce`, which refuses ornamental lots (`NON_PRODUCE_CROP` via `produceHoldingProfileForCrop`, `crop-quality.ts:717`), while the real action is `manage_storage action=hold_flowers` (`storage.ts:2391`, not advertised in the tool description). See FB-20.

## How to fix

1. Read persisted contamination in `settle_specialty_contract` (call `storagePestBuyerGate(state, lot.id)`) and stop honouring the caller `contaminated` flag except as a strict downgrade that is echoed.
2. Align the handler's ignored-key list with the published schema (single source: derive both from the same arg table).
3. On re-sign, either renew or echo the rejected slot as `ignoredArgs`.
4. Bind `reserveSlot` to a signed contract id and its booked slot, or remove it.
5. Fix the `hold_flowers` alias to `manage_storage` and document the action in that tool's description.
