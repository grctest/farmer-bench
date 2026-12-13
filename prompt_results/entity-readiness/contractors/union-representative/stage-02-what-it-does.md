# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional** (UN-02: the advice only blocks payroll; it changes no wage or condition term).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Reply resolves on `consult.reliability` | `advanceConsultationNight` writes `confidence`/`suggestion` | source-verified: `src/farmbench/engine/consultation.ts:527-722` |
| Advice consumed by a labour gate | `unionRepLabourBlock` reads the latest resolved labour advice and `pay_payroll` refuses when it is stale or below threshold | source-verified: `consultation.ts:1176-1247`; `src/farmbench/tools/registry/labor-payroll.ts:51-62` |
| 0.80/0.06 draw shapes a real decision | confidence < 0.6 -> block; the draw uses the catalog accuracy | source-verified: `consultation.ts:555-575,1238-1245` |
| Advice changes a wage or condition term | **no**: no code writes a wage, benefit or working-condition field from the advice; the only consumer is a refusal gate | source-verified: `consultation.ts:1176-1247`; `labor-payroll.ts:51` (UN-02) |
| Bounded spend authority connected | **no caller**: `MAX_SPEND_AUTHORITY_CENTS` is used only to validate a spend limit in `workforce.ts`, not by any union path | source-verified: `src/farmbench/engine/workforce.ts:68,860` (UN-02) |
| Fee never charged with advice missing | a resolved reply always has a suggestion | source-verified: `consultation.ts:527-575` |
