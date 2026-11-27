# Findings and fixes — the specialty contract farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Doc-named `cleanoutComplete` is dead; live gate uses `cleanoutEvidenceStatus` | specialty-contracts.ts:247,1156; lat.md/marketing-channels.md:15 |
| F-02 | MEDIUM | IP lots stamped under `specialtyIdentity` vanish from observation opportunities | observe-views.ts:932-947; markets-specialty.ts:184-199 |
| F-03 | MEDIUM | Reference `specialty_ip_malting_sale` scenario never calls a specialty tool | scripted.ts:1172-1191 |
| F-04 | MEDIUM | Required seed-1 forged-mark probe blocked (EIO) | README Probe note |
| F-05 | LOW | Several specialty tools lack explicit provider schemas | markets-specialty.ts:400,588,726 |
| F-06 | INFO | Gate failure codes and enablingTool are source-verified, not runtime-probed | markets-specialty.ts:1247-1259,1429-1452 |

## Detailed fixes

### F-01 (MEDIUM) — `cleanoutComplete` is a dead advertised helper

**Evidence:** `specialty-contracts.ts:247-253` is referenced only by its definition, public re-exports and tests; `specialtyIdentityGates` at `:1156-1160` calls `cleanoutEvidenceStatus` directly, and `lat.md/marketing-channels.md:15` names `cleanoutComplete` as the gate.

**Fix:** Route the gate's cleanout branch through `cleanoutComplete`, or delete the helper and correct the lat.md link to `cleanoutEvidenceStatus`.

### F-02 (MEDIUM) — Stamped IP lots drop out of observation

**Evidence:** `withLotIdentity` (`markets-specialty.ts:184-199`) writes `lot.specialtyIdentity.programmeId`; `observe-views.ts:933-935` filters only `lot.programmeId`.

**Fix:** Resolve `lot.specialtyIdentity?.programmeId ?? lot.programmeId` in the filter and premium lookup.

### F-03 (MEDIUM) — Reference scenario is not a specialty sale

**Evidence:** `scripted.ts:1172-1191` calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` with corn.

**Fix:** Drive `sign_specialty_contract` → `sample_lot` → `settle_specialty_contract` and add a failed-gate counterfactual to the baseline.

### F-04 (MEDIUM) — Runtime probe unavailable

**Evidence:** Three CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run the forged-mark/missing-document probe on a clean mount and record the exact code and enablingTool.

### F-05 (LOW) — Thin provider schemas for specialty tools

**Evidence:** `input-schema-fallbacks.json` has no per-tool entries for `sign_specialty_contract`, `file_specialty_document`, `record_isolation`.

**Fix:** Declare `schemaWithExtraArgs` for each with its actual handler keys.

### F-06 (INFO) — No runtime claim

**Evidence:** Rejections at `markets-specialty.ts:1247-1259` and `:1429-1452` include enablingTool, but were not observed at runtime.

**Fix:** Verify on a clean mount before treating as runtime-proven.

---

Back to [README](README.md)
