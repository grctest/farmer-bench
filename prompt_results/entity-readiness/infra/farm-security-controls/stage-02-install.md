# Stage 2 - Install

**Verdict: Fully functional** for one install; stacking across sites is bounded but
uncapped per control (Stage 4, FS-02).

## Evidence matrix

| Item | Evidence |
| --- | --- |
| One cost post | `paySecurity` debits `repairs`, credits `cash` - `farm-security.ts:175-193` (source-verified) |
| Cash pre-check | `INSUFFICIENT_FUNDS` - `farm-security.ts:217-219` (source-verified) |
| Power pre-check | `POWER_UNAVAILABLE` for lighting/alarm - `farm-security.ts:207-209` (source-verified) |
| Unique id | `uniqueNoticeId('SEC-site-control', controls)` - `farm-security.ts:220-228` (source-verified) |
| Duplicate same site+control | `DUPLICATE_CONTROL` - `farm-security.ts:210-213` (source-verified) |
| Cap | `RECORD_CAP_EXCEEDED` at 12 - `farm-security.ts:214-216` (source-verified) |

## Trace

Handler -> `installSecurityControl` -> guards -> `paySecurity` -> append
`SecurityControlRecord`. The ledger post and the record append happen in one
function; a rejected install returns the original state. Note: the prompt's
"Current implementation notes" say duplicate install is not refused (F-S1); current
source **does** refuse a duplicate at the same site and control. What remains is
that the same control can be installed at many different sites and each multiplies
coverage.
