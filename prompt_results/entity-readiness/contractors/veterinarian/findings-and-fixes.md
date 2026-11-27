# Findings and fixes — Veterinarian

Source-first audit of 2026-11-27. Severity rubric: Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | VET-05 |
| Medium | 4 | S-01, S-02, S-03, S-04 |
| Low | 0 | — |

## VET-05 — Named vet-engine module `src/farmbench/engine/livestock/call-vet.ts` does not exist; the handler is module-private in the livestock tool registry (High)

**Evidence:** `src/farmbench/engine/livestock/call-vet.ts` was not found in `src/farmbench/**`; the implemented handler is the module-private `function callVetLivestock` at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:924-1007`, wired as `call_vet` at `:1659`.

**Fix (exact file/symbol):** Create `src/farmbench/engine/livestock/call-vet.ts` exporting `callVetLivestock` with the 8000¢ flat fee, `COUNTERPARTY.vet` standing check, `clearHerdDisease` effect and `VET_SCRIPT_REQUIRED` gate; re-export it from the livestock tool registry handler.

**Positive regression scenario:** A named, exported vet-engine module owns the procedure and the tool registry delegates to it.

**Negative regression scenario:** The advertised engine module is absent and the procedure logic is buried in a tool registry file.

## S-01 — `request_consultation` is documented/named but is only an alias, not a first-class provider-visible schema entry (Medium)

**Evidence:** `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29-31` maps `request_consultation → manage_consultation`; `src/farmbench/tools/registry.ts#findTool:673-676` resolves it, but `providerVisibleTools`/`exportToolSchemas` (`:735-738,801-860`) only expose `manage_consultation`.

**Fix (exact file/symbol):** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — register the documented name as a provider-visible entry (or update the docs/prompt to the canonical `manage_consultation action=request`).

**Positive regression scenario:** A provider that lists schemas sees the documented `request_consultation` name.

**Negative regression scenario:** A provider that lists schemas cannot find the documented name and must discover the alias.

## S-02 — Booking standing is granted at request time but never reversed on cancellation (Medium)

**Evidence:** `requestConsultation` calls `adjustReputation(..., +1, "consultation booked", ...)` for standing-tracked specialists (`consultation.ts:466-498`); `cancelConsultation` (`:1300-1355`) deletes the record and at most reverses cash, with no matching `-1`.

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — mirror the booking delta with a single `-1` for the same counterparty keys when the cancelled record had granted it.

**Positive regression scenario:** Cancel-before-reply leaves standing at its pre-booking value.

**Negative regression scenario:** Repeated book+cancel cycles ratchet standing upward without a delivered consultation.

## S-03 — Ready replies produce a `CONSULT_REPLY_READY` notice but no advisory alert naming the next tool for most specialists (Medium)

**Evidence:** `consultationAlerts` emits ready-advice alerts only for `agronomist`/`crop` (`:1251-1271`) and expiry alerts for `union_rep` (`:1272-1289`); pending alerts (`:1234-1250`) use `consultEnablingTool` on an unresolved record, which returns the status tool (`:1001-1016`).

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#consultationAlerts` and `#consultEnablingTool` — emit a resolved-reply alert for every specialist whose reply is fresh, using the persisted suggestion to name the next enabling tool.

**Positive regression scenario:** A resolved vet/nutritionist/accountant/lawyer reply appears in observation with its suggestion and next tool.

**Negative regression scenario:** The agent sees only a generic notice plus a status call, and must re-open status to learn the suggestion.

## S-04 — Cancellation refunds only accountant and union-rep; other specialists forfeit the full fee silently (Medium)

**Evidence:** `cancelConsultation` sets `refundable = specialistId === accountant || union_rep` (`consultation.ts:1312-1315`); other specialists delete the record with no ledger reversal (`:1335-1349`).

**Fix (exact file/symbol):** `src/farmbench/engine/consultation.ts#cancelConsultation` — make the refund policy explicit and published per specialist (or post a documented forfeiture entry) instead of a silent fee retention.

**Positive regression scenario:** A cancelled vet/lawyer/agronomist/nutritionist consult has a visible fee outcome.

**Negative regression scenario:** The fee debit remains with no receipt, record or explanation of the forfeiture.
