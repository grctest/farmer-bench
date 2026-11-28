# Findings and fixes — Veterinarian (re-run 2026-11-28)

Source-first re-audit. Every gap was re-verified against current `src/`; resolved items are marked **NOW-FIXED**. Severity rubric as in the prompt.

| ID | Severity | Status |
|---|---|---|
| S-01 | Medium | OPEN |
| S-02 | Medium | OPEN |
| S-03 | Medium | OPEN |
| S-04 | Medium | OPEN |
| VET-06 | Medium | OPEN |
| VET-05 | High | NOW-FIXED |

## S-01 — `request_consultation` is an alias, not a provider-visible schema entry (Medium, OPEN)

**Evidence:** `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31` maps `request_consultation -> manage_consultation`; `findTool` resolves it (`registry.ts:674-676`), but `providerVisibleTools` returns only registered tools (`:736-738`) and `exportToolSchemas` projects that list (`:802-822`), exposing `manage_consultation` only. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — register the documented name as a provider-visible entry, or update the docs/prompt to the canonical `manage_consultation action=request`.

**Positive regression scenario:** A provider listing schemas sees the documented `request_consultation` name.

**Negative regression scenario:** A provider listing schemas cannot find the documented name and must discover the alias.

## S-02 — booking standing is granted at request time but not reversed on cancellation (Medium, OPEN)

**Evidence:** `requestConsultation` applies `+1` to persisted standing for vet/agronomist/cropConsultant/nutritionist (`consultation.ts:466-498`). `advanceConsultationNight` now applies a settlement delta of `-1` for `seek_second_opinion` and `+1` otherwise (`:642-667`) — partial improvement — but `cancelConsultation` (`:1300-1355`) deletes the record with no matching `-1`, so a book+cancel cycle ratchets standing. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — mirror the booking delta with a single `-1` for the same counterparty keys when the cancelled record had granted it.

**Positive regression scenario:** Cancel-before-reply leaves standing at its pre-booking value.

**Negative regression scenario:** Repeated book+cancel cycles raise standing without a delivered consultation.

## S-03 — ready replies emit a notice but no advisory alert naming the next tool for most specialists (Medium, OPEN)

**Evidence:** `src/farmbench/engine/consultation.ts#consultationAlerts` emits ready-advice alerts only for `agronomist`/`crop` (`:1251-1271`) and expiry alerts for `union_rep` (`:1272-1289`); pending alerts call `consultEnablingTool` on an unresolved record, returning the status tool (`:1234-1250, 1001-1016`). `CONSULT_REPLY_READY` is posted at `:630-639`. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#consultationAlerts` and `#consultEnablingTool` — emit a resolved-reply alert for every specialist whose reply is fresh, using the persisted suggestion to name the next enabling tool.

**Positive regression scenario:** A resolved vet/nutritionist/accountant/lawyer reply appears in observation with its suggestion and next tool.

**Negative regression scenario:** The agent sees only a generic notice plus a status call and must re-open status to learn the suggestion.

## S-04 — cancellation refunds only accountant and union-rep; other specialists forfeit silently (Medium, OPEN)

**Evidence:** `src/farmbench/engine/consultation.ts#cancelConsultation` sets `refundable = (accountant || union_rep) && costCents > 0` (`:1312-1315`); other specialists delete the record with no ledger reversal (`:1335-1349`). The policy is now published in the tool description (`tools/registry/consultation.ts:138`), which mitigates disclosure but still leaves no forfeiture receipt. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — make the refund policy explicit and published per specialist and post a documented forfeiture entry (or refund) for every specialist.

**Positive regression scenario:** A cancelled vet/lawyer/agronomist/nutritionist consult has a visible, balanced fee outcome.

**Negative regression scenario:** The fee debit remains with no receipt, record or explanation of the forfeiture.

## VET-06 — new vet-engine module is unwired; live handler is still the private duplicate (Medium, OPEN)

**Evidence:** No file imports `engine/livestock/call-vet.ts` (exhaustive search of `src/farmbench/**`). The live `call_vet` handler remains the module-private `callVetLivestock` at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:924-1007`, mapped at `:1659`. The two implementations duplicate the same fee/standing/script/health logic and can drift. **source-verified.**

**Fix (exact file/symbol):** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` — delete the private `callVetLivestock` (`:924-1007`) and import/re-export the exported `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` for the `call_vet` map entry at `:1659`.

**Positive regression scenario:** The public `call_vet` action dispatches into the single engine-owned vet procedure.

**Negative regression scenario:** A future fee or gate change in the engine module is ignored by the live tool handler.

## VET-05 — dedicated vet-engine module absent (RESOLVED) (High, NOW-FIXED)

**Evidence:** The stale citation `src/farmbench/engine/livestock/call-vet.ts` now exists in current source: it exports `callVetLivestock` with `FEE_CENTS = 8000`, `VET_SCRIPT_REQUIRED`, a `COUNTERPARTY.vet` standing fee multiplier, cash gate, `clearHerdDisease` and `+10` health (`:16-95`). The specific gap recorded by the 2026-11-27 audit is closed. **source-verified; fixed after the 2026-11-27 audit.**

**Fix (exact file/symbol):** No source change required for the reported gap. See VET-06 for the remaining wiring gap.

**Positive regression scenario:** A named, exported vet-engine module owns the procedure contract.

**Negative regression scenario:** The advertised module is absent again (would be a regression).
