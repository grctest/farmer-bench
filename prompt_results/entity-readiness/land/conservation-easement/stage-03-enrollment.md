# Stage 03 — Enrollment

**Stage verdict:** Fully functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `enrollLandEnterprise` exposed via tool | `tools/registry/land-enterprises.ts:44` | source-verified |
| Binds one parcel to one id | `land-enterprises.ts:171-188` (`LAND-${kind}-${year}-${n+1}`) | source-verified |
| Duplicate same-year enrollment rejects specifically | `:151-158` `PRECONDITION_FAILED` | source-verified |
| Invalid acres / unknown field / cap reject | `:140-150` | source-verified |
| Duty record created for day 120 | `:180-187` | source-verified |

**Trace:** `TOOL_REGISTRY` → `enroll_land_enterprise` → handler → `enrollLandEnterprise` → state + ledger → observation → `assertStateInvariants`. Non-destructive on every rejection.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `land-enterprises.ts#LAND_ENTERPRISES.conservation_easement / #enrollLandEnterprise / #advanceLandEnterpriseNight`. No dispatcher probe, live provider, `bun test` or full suite was run.
