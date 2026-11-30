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

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — C-01/C-02 booking and partial-acre scope caveats**. Current authority/authorities: `land-enterprises.ts#LAND_ENTERPRISES.conservation_easement / #enrollLandEnterprise / #advanceLandEnterpriseNight`. No dispatcher probe, live provider, `bun test` or full suite was run.
