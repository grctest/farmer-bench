# Findings and fixes - veterinarian (`vet`)

Counts: Critical 0 - High 0 - Medium 3 - Low 6.
All findings are **source-verified** against the current tree; none are runtime-probed.
Runtime behaviour is **not re-probed** (source-only audit; no dispatcher probe authorised).

---

## VET-01 (Medium) - The global 24-consult cap is lifetime and never resets, while the per-specialist cap resets yearly

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/consultation.ts:95,388-398`; `src/farmbench/tools/registry/consultation.ts:188-195`; `src/farmbench/engine/consultation.ts:1330-1340`.
- **Why:** requests are retained forever (only unreplied ones can be cancelled), and `MAX_CONSULTATIONS = 24` counts every retained request. The per-specialist cap of 6 counts only the current year. After 24 lifetime requests the consult tool is permanently exhausted, and the status/alert readout shows lifetime per-specialist usage against a per-year cap, so year 2 can display 6/6 while the engine would allow more.
- **Fix:** prune resolved requests older than the stale window, or make the global cap per-year like the specialist cap; count `perSpecialistUsed` for the current `clock.yearIndex` and label it `perSpecialistThisYear`.
- **Positive regression:** after 24+ lifetime consults the tool still accepts a request in a new year (if the cap is per-year or old records are pruned); six year-1 vet consults show 0/6 in year 2.
- **Negative regression:** the seventh consult of one specialist in the same year is still rejected without a charge.

## VET-02 (Medium) - Cancelling a vet consultation always forfeits the fee

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1424-1458`.
- **Why:** only accountant and union-rep requests are refundable; a vet cancel posts the fee to `losses` with no cash refund. The notice discloses the forfeiture, and -1 standing reverses the booking +1, but there is no recovery path for a consult booked on the wrong topic/field or before the herd died.
- **Fix:** refund (or partially refund) an unreplied vet consult like the accountant, or document the no-refund term in the tool description.
- **Positive regression:** cancelling an unreplied vet consult before arrival returns the fee and emits a refund notice.
- **Negative regression:** cancelling a resolved consult is still refused (`PRECONDITION_FAILED`).

## VET-03 (Medium) - A vet visit effectively costs 16,000c, and reissuing the script charges again

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/animal-care.ts:1510-1575`; `src/farmbench/engine/livestock/call-vet.ts:14-40`; `src/farmbench/engine/livestock-husbandry.ts:1133-1186`.
- **Why:** `call_vet` requires a script, and `issue_vet_script` charges the same 8,000c "vet-visit fee" before the visit's own 8,000c. Issuing the same herd/kind script again on the same day charges 8,000c again and replaces the record (the id is keyed by year-day-herd-kind). The prompt and tool text advertise an 8,000c flat visit.
- **Fix:** either fold the script into the visit (one fee), price the script separately and disclose it, or refuse a reissue when a valid script already exists.
- **Positive regression:** a vet visit with a valid script costs exactly the published visit fee once; a second issue for an existing valid script is refused or free.
- **Negative regression:** a visit without any script is still refused with `VET_SCRIPT_REQUIRED`, and a different herd/kind still needs its own script.

## VET-04 (Low) - The vet can suggest `seek_second_opinion`, but only crop/nutrition consults can resolve one

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1019-1028` (precondition); `:570-575` (low-confidence suggestion); `src/farmbench/tools/registry/consultation.ts:277-320` (`resolve_second_opinion` action).
- **Why:** a low-confidence vet reply carries `seek_second_opinion`, but `resolveSecondOpinion` accepts only `agronomist`/`crop` and `nutritionist`/`nutrition`, so `manage_consultation action=resolve_second_opinion` on a vet consult returns `PRECONDITION_FAILED`. `consultEnablingTool` maps health to `call_vet`, so the agent is not stranded, but the suggestion label has no matching vet action.
- **Fix:** accept vet/health records in `resolveSecondOpinion` (reconciling two vet replies) or suppress the label for vet and emit an explicit `call_vet` reason.
- **Positive regression:** a low-confidence vet reply either resolves against a second vet reply or is never labelled `seek_second_opinion`; the enabling tool stays `call_vet`.
- **Negative regression:** crop and nutrition second-opinion reconciliation is unchanged and charges no extra fee.

## VET-05 (Low) - The consult fee is standing-scaled, not fixed at 25,000c

- **Evidence:** source-verified.
- **Location:** `consultation.ts:402-414`; `src/farmbench/engine/reputation.ts:108-129`; `src/farmbench/engine/state/invariants-extra.ts:1458-1475`.
- **Why:** the vet fee is multiplied by `reputationServiceFeeMultiplier` (0.95..1.05), so it ranges 23,750-26,250c; `SPECIALISTS.vet.costCents` is only the base. Other specialists are charged the exact catalog fee.
- **Fix:** either document the standing-scaled vet fee in the prompt/tool text, or charge the base fee and apply standing only to terms.
- **Positive regression:** documentation and status agree that the vet fee is 25,000c x standing multiplier.
- **Negative regression:** at neutral standing the fee is exactly 25,000c.

## VET-06 (Low) - `request_consultation` is an alias entry, not a primary registration

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:391-410`; `src/farmbench/tools/registry.ts:1066`.
- **Why:** the prompt expects `consultationToolEntries` to expose `request_consultation`; in source it is a spread alias in `consultationAliasToolEntries` over `manage_consultation`. The schema is shared, so no argument is missing, but the documented entry point is not the registered primary.
- **Fix:** correct the documentation, or register `request_consultation` as the primary name with `manage_consultation` as the alias.
- **Positive regression:** docs and registration agree on which name is primary.
- **Negative regression:** both names still route to the same handler and ledger path.

## VET-07 (Low) - `call_vet` clears disease quarantine but not bought-in movement quarantine

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-disease.ts:182-190,391-396`; `src/farmbench/engine/livestock-sale-gate.ts:546-557`; `src/farmbench/engine/state/herd-state.ts:278`.
- **Why:** `clearHerdDisease` removes `herd.disease` (including its `quarantined` flag), but `herd.quarantineUntilDay` is a separate bought-in hold that `call_vet` does not touch; sales remain blocked until that day.
- **Fix:** document that the vet clears disease quarantine only, or add an explicit clearance path for movement quarantine (with regulatory justification).
- **Positive regression:** the prompt and tool text say "clears disease and its quarantine"; a positive-test quarantine is cleared by the visit.
- **Negative regression:** a bought-in movement quarantine is not silently cleared by a visit without a clearance record.

## VET-08 (Low) - Assisted-birth fees are method-dependent, not a flat 12,000c

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-ration.ts:1331-1335`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:792-858`.
- **Why:** the prompt quotes 12,000c; source charges 3,000c (jack, the default method), 12,000c (vet) or 35,000c (section). The method is a caller choice with different outcomes (calf survival and dam health penalty).
- **Fix:** document the three methods and fees; if 12,000c is meant to be the vet-attended price, require `method: 'vet'` for that quote.
- **Positive regression:** the docs list jack/vet/section prices and outcomes.
- **Negative regression:** an unknown method is still `VALIDATION_ERROR` with the allowed list.

## VET-09 (Low) - The pending-consult alert names the action tool before the reply is ready

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1114,1348-1365`.
- **Why:** `consultEnablingTool` ignores arrival, so a pending health consult alert already says to use `manage_livestock action=call_vet`, even though the advice has not arrived. An agent can act (and pay a procedure fee) without the paid reply it just bought.
- **Fix:** for unresolved requests, name `manage_consultation action=status` (or the reply day) and expose the action tool only once the reply is resolved.
- **Positive regression:** a pending vet alert names status/reply day; after resolution it names `call_vet`.
- **Negative regression:** the resolved advice alert still names the concrete action.

---

## Shared notes

- S-02 (cancel standing reversal) is confirmed resolved for the vet: -1 mirrors the booking +1 (`consultation.ts:1490-1498`).
- VET-05/VET-06 from the prior run (vet-engine module ownership and wiring) are confirmed resolved: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` exists and is registered as `call_vet` (`registry-livestock-husbandry.ts:11,1588`).
- S-03 (no ready-reply alert) does not reproduce as described: `consultationAlerts` emits pending and advice events for the vet and Night emits `CONSULT_REPLY_READY`.
