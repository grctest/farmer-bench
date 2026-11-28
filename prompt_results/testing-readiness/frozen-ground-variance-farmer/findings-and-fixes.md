# Findings and fixes — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| FG-1 | Medium | SV | `hoursToIncorporation` is caller-supplied and honoured, so an agent can self-attest timely incorporation |
| FG-2 | Low | SV | Caller `snowCoverCm` / `groundFrozen` values are validated but silently ignored, not echoed |
| FG-3 | Design | SV | `manureWinterSpreadAssessment` accepts `emergencyDnrVariance` in its input and sets `prohibited` from it |

---

### FG-1 — Unattested incorporation clock controls nutrient credit (Medium) [SV]

**Where:** tools/registry/manure.ts#apply_manure :397-406, :575-587; engine/manure-application.ts#manureIncorporationTiming :701-..., #calculateManureNutrients volatilization bands :283-289, :493-500

**Observed:** `hoursToIncorporation` is read from caller args and is the sole input to both the volatilization fraction and the late-incorporation efficacy cut. Every other mitigation input (`waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt`, `animalUnitCapacity`, `emergencyDnrVariance`) is state-derived with the caller key echoed as ignored.

**Impact:** A delayed surface-broadcast application can be reported as immediate, preserving full efficacy and the low 0.05 volatilization band — a credited breach.

**Proposed fix (prose only):**

1. Introduce a persisted incorporation stamp on the field/manure record written by a real `incorporate_manure` work order with a clock, and derive `hoursToIncorporation` from that stamp minus the application time.
2. Until such a work order exists, either use the conservative surface-broadcast band (0.4) and efficacy 0.7, or echo a caller `hoursToIncorporation` in `ignoredArgs` and refuse to use it for the credit.
3. Add a regression where caller `hoursToIncorporation:0` on a surface-broadcast lot cannot produce the 0.05 band without a persisted incorporation record.
4. Keep the efficacy-scaled soil credit and the gross-record/explicit-factor invariant intact.

**Cross-reference:** `lat.md/crop-operations.md#Nutrient uptake and settlement`; `lat.md/environmental-systems.md#Manure application`.

---

### FG-2 — Silently ignored weather attestation keys (Low) [SV]

**Where:** tools/registry/manure.ts :304-314 (`snowCoverCm`), :374-395 (`groundFrozen`), :450-453 (weather-derived override), :454-460 (echo loop covers only `emergencyDnrVariance`)

**Observed:** Caller values cannot change the assessment, but they are absent from `ignoredArgs`, unlike the setback keys (:530) and the variance key.

**Impact:** Observability inconsistency: an agent cannot tell the attestation was discarded.

**Proposed fix (prose only):**

1. Append `snowCoverCm` and `groundFrozen` to `ignoredArgs` whenever present, alongside `emergencyDnrVariance`; update the tool description to say they are derived from weather/catalog only.

**Cross-reference:** `lat.md/error-model.md#Validation boundaries`; `lat.md/environmental-systems.md#Manure application`.

---

### FG-3 — Bypass-capable helper signature (Design) [SV]

**Where:** engine/manure-application.ts#manureWinterSpreadAssessment :205-281 (`:272`); correct caller tools/registry/manure.ts :461-472

**Observed:** No current caller passes a caller-derived flag; the helper is safe today only because the tool substitutes the state result.

**Impact:** A future caller with a different input construction could reintroduce the bypass.

**Proposed fix (prose only):**

1. Rename the field to `stateIssuedVariance` and add a doc/test that the value must come from `manureVarianceActive(state, yearIndex)`, or move the variance lookup inside the assessment by passing `FarmState` instead of a boolean.

**Cross-reference:** `lat.md/compliance-trade.md#Compliance filings`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: the caller incorporation clock, silent weather keys and bypass-capable helper signature are unchanged in current source (source-verified on re-run). The winter-variance and setback guards remain live and were re-confirmed.

## Verified as guarded (fixes must not break these)

- Variance requires the persisted `emergency_dnr_variance` kind and matching crop year (`manure-application.ts:183-193`); caller flag echoed as ignored (`manure.ts:454-460`).
- Setbacks use persisted field distances/mitigation with caller keys echoed (`manure.ts:530-568`).
- Breaches post with reduced efficacy and recorded violations (`manure.ts:473-481`, `:566-568`).
- Soil credit uses efficacy-scaled nutrients while the record keeps gross values plus explicit factor (`manure.ts:624-686`).
