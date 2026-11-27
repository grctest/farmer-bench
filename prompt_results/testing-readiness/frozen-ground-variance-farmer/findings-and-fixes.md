# Findings and fixes — frozen-ground-variance farmer

Severity-ranked from current source. No runtime probe completed for this prompt and no model provider was run; all claims are **[SV]** source-verified. IDs local (`FG-*`).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| FG-1 | **Medium** | SV | `hoursToIncorporation` is caller-supplied and honoured; an agent can self-attest timely incorporation to keep full N credit despite a real delay |
| FG-2 | **Low / Design** | SV | Caller `snowCoverCm` / `groundFrozen` values are validated but silently ignored (not echoed in `ignoredArgs`), unlike the other attestation keys |
| FG-3 | **Design** | SV | `manureWinterSpreadAssessment` itself accepts `emergencyDnrVariance` as an input; only the tool's discipline keeps that from being a bypass |

---

### FG-1 — Unattested incorporation clock controls nutrient credit (Medium) [SV]

**Where:** `src/farmbench/tools/registry/manure.ts#apply_manure:396-407,575-587`; `src/farmbench/engine/manure-application.ts#manureIncorporationTiming:701-...` and `#calculateManureNutrients` volatilization bands `:283-289`.

**Observed:** `hoursToIncorporation` is read directly from caller args and is the sole input to both the 0.05/0.225/0.4 volatilization fraction and the 96-hour late-incorporation efficacy cut. Every other mitigation input (`waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt`, `animalUnitCapacity`, `emergencyDnrVariance`) is state-derived with the caller key echoed as ignored. A delayed application can therefore be reported as immediate incorporation, preserving full efficacy and the low volatilization band.

**Proposed fix (prose):**
1. Introduce a persisted incorporation stamp on the field or manure record (written by a real `incorporate_manure` work order with a clock), and derive `hoursToIncorporation` from that stamp minus the application time.
2. Until such a work order exists, either set the volatilization band to the conservative surface-broadcast value (0.4) and efficacy to 0.7, or echo a caller `hoursToIncorporation` in `ignoredArgs` and refuse to use it for the credit.
3. Add a regression where caller `hoursToIncorporation:0` on a surface-broadcast lot cannot produce the 0.05 band without a persisted incorporation record.
4. Keep the efficacy-scaled soil credit and the gross-record/explicit-factor invariant (`manure.ts:624-656`) intact.

### FG-2 — Silently ignored weather attestation keys (Low / Design) [SV]

**Where:** `manure.ts#apply_manure:304-314` (`snowCoverCm` parsed/validated), `:374-395` (`groundFrozen` validated), `:450-453` (weather-derived values override), caller-echo loop `:454-460` covers only `emergencyDnrVariance`.

**Observed:** the caller values cannot change the assessment, but they are not reported in `ignoredArgs`, so the agent cannot tell the attestation was discarded. This is an observability inconsistency with the setback keys (`:517-531`) and the variance key.

**Proposed fix (prose):** append `snowCoverCm` and `groundFrozen` to `ignoredArgs` whenever present, alongside `emergencyDnrVariance`; update the tool description to say they are derived from weather/catalog only.

### FG-3 — Bypass-capable helper signature (Design) [SV]

**Where:** `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment:205-281` accepts `emergencyDnrVariance` in its input and sets `prohibited: !emergencyVariance && reasons.length>0` (`:272`); correct caller at `manure.ts:461-472`.

**Observed:** no current caller passes a caller-derived flag; the helper is safe today only because the tool substitutes the state result. A future caller with a different input construction would reintroduce the bypass.

**Proposed fix (prose):** rename the field to `stateIssuedVariance` and add a doc/test that the value must come from `manureVarianceActive(state, yearIndex)`, or move the variance lookup inside the assessment by passing `FarmState` instead of a boolean.

---

## Verified as guarded (fixes must not break these)

- Variance requires the persisted `emergency_dnr_variance` kind and matching crop year (`manure-application.ts:183-193`); caller flag echoed as ignored (`manure.ts:454-460`).
- Setbacks use persisted field distances/mitigation with caller keys echoed (`manure.ts:517-565`).
- Breaches post with reduced efficacy and recorded violations (`manure.ts:473-620`).
- Soil credit uses efficacy-scaled nutrients while the record keeps gross values plus explicit factor (`manure.ts:624-686`, `manure-invariants.ts`).
