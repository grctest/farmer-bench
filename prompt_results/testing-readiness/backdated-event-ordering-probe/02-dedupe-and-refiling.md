# Dedupe and re-filing

## What the design promises

- The prompt: a second filing for the same event, field and year returns a dedupe result and pays nothing.
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: obligations settle once through persisted completion keys.

## What the code does (source-verified)

- Claim dedupe: `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey(kind, eventId, fieldId, yearIndex)` = `disaster_aid:<kind>:<event>:<field>:<year>`. The handler refuses with `ALREADY_FILED` when `programsState.applications` already contains it (260-275), and on success appends both the pool application id and the dedupe key plus a `grant_payment` scheduled item `AID-<dedupeKey>`.
- Recovery cap: `disasterRecoveryKey(eventId, fieldId, yearIndex)` accumulates in `programsState.funds`, and `evaluateDisasterAid` returns `RECOVERY_CAP_EXCEEDED` when prior recovery exhausts `acres * DISASTER_AID_MAX_RATE_CENTS`.
- Document truth: a claim whose caller documents differ from the filing returns `UNVERIFIED_DOCUMENT`; a mismatched loss day or acres returns `INVALID_LOSS`.
- Filing overwrite: `#recordAidFiling` (91-115) filters any existing filing with the same `eventId`/`yearIndex` and appends the new one (bounded to 24). A second filing for the same event/year therefore silently replaces the first - it is not an append-only record and returns no dedupe result.

## Verdict

PASS for payment dedupe (a second claim pays nothing). The filing record itself is last-write-wins; see F2.
