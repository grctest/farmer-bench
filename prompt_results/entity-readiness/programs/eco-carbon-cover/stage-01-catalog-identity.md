# Stage 1 — Catalog identity

Verifies `eco-carbon-cover` terms load and the practice is catalog-bound.

| Claim | Evidence | Class |
|---|---|---|
| Row loads | `catalog/data/ecosystem-markets/programs.json:4-19` (carbon, `cover_crop`, corn/soybean/winter_wheat, 5y, permanence 10y, 350¢/acre fee, 1800¢/tCO2e) | source-verified |
| Practice eligibility | `engine/ecosystem-markets.ts#ecosystemPracticeEligible:89-100` requires `practice === program.practice` and eligible crop | source-verified |
| Caller label rejected | `ecosystemEnrollmentRecord:137-141` throws on mismatch → handler `VALIDATION_ERROR` | source-verified |
| Short-term option | `ecosystemEnrollmentRecordForSeason:287-294` sets 1-year contract | source-verified |

**Trace:** catalog → `ecosystemShortTermProgram` → `ecosystemEnrollmentRecordForSeason` → record. No caller-supplied price/practice survives.
**Verdict:** PASS.
