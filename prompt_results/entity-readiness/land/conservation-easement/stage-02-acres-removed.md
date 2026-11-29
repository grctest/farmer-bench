# Stage 02 — Acres removed

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `croppingAcresForLandEnterprise` returns `max(0, acres − enrolledAcres)` | `land-enterprises.ts:24-29` | source-verified |
| Fully committed field skips crop development | `agronomy.ts#cropFullyCommittedForField:742-748`, called `:821,1538` | source-verified |
| Partial acres scale development instead of hard exclusion | `agronomy.ts:737` | **C-02** — source-verified |
| `enrolledAcres`/`enterpriseUse` persisted on field | `land-enterprises.ts:206-216` | source-verified |

**Trace:** enrollment → `FieldState.enrolledAcres`/`enterpriseUse` → `agronomy.ts` daily development → stand → plant/harvest fan-out. The exclusion is a real production gate for fully committed fields, but not a strict acre-level exclusion for partial enrollments.

**Findings:** [C-02](../findings-and-fixes.md).
