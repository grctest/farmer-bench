# Stage 4 — Cap computation

## Question

Is the phase cap applied to every call, does it reflect documented phase rules, and is a capped call distinguished from a rejection?

## Intended contract (docs)

`lat.md/enterprise-economics.md#Ancillary income:11` says `ancillaryIncomeCents` computes income and `phaseAncillaryCapCents` caps it per phase, with `cappedAncillaryIncomeCents` applying the cap; a capped job still posts real cash and returns `OK` with the capped amount in `data`. `lat.md/community-welfare.md#Owner work capacity:49-53` says owner hours are finite and recorded, so an ancillary job must respect real capacity.

## Live caller chain

Every helper named in the docs has a live caller in `src/farmbench/tools/registry/finance.ts#recordAncillaryIncome:1717-2074` (imports at `:5-13`):

| Helper | Definition | Live call |
|---|---|---|
| `ownerHourConflict` | `ancillary-income.ts:72-79` | `finance.ts:1816` |
| `offFarmWageCents` | `:82-91` | `:1824` |
| `ancillaryIncomeCents` | `:39-53` | `:1829-1834` (cap arg `Number.MAX_SAFE_INTEGER`) |
| `ancillaryDominanceGuard` | `:174-179` | `:1838` |
| `phaseAncillaryCapCents` | `:30-36` | `:1847` |
| `cappedAncillaryIncomeCents` | `:56-64` | `:1850` |
| `customWorkLateLiabilityCents` | `:139-153` | `:1900-1903` |
| `customWorkMarginCents` | `:119-130` | `:1904-1911` |

The module's leading `// @intentional-unwired: … other helpers in this module are public API only.` comment (`ancillary-income.ts:1`) is factually stale: all eight helpers are live.

## What works

- The phase table is `morning 6000`, `afternoon 9000`, `evening 4500`, `night 3000` cents (probe A0; `ancillary-income.ts:21-26`). `phaseAncillaryCapCents` throws `RangeError` on an unknown phase (`:31-35`).
- `cappedAncillaryIncomeCents(10000,'morning')` → `{incomeCents:6000, capped:true}` (probe A0), and at the live call site the first `10000`-cent gross recorded exactly `6000` (probe B1 n1).
- Cumulative accounting within a phase is real: the seam stores `capPhase`, `capDay`, `capYearIndex`, and `recordedThisPhaseCents` (`finance.ts:1840-1846`, `:2034-2045`), and `Math.min(capped.incomeCents, remainingCap)` at `:1851-1853` prevents a second payout in the same phase.
- A cap is `OK`, never a rejection code (probe B1 n2: `code:'OK'`, `status:'ok'`, `failureCounts: []`).

## What is broken or missing for an AI agent

- **The helper's cap is bypassed in gross computation.** `ancillaryIncomeCents` is called with `Number.MAX_SAFE_INTEGER` as its `capCents` argument (`finance.ts:1833`), so the documented "ancillaryIncomeCents computes income and phaseAncillaryCapCents caps it" chain is actually two independent steps; only `cappedAncillaryIncomeCents` enforces the phase cap. This is functionally equivalent today but means changing `PHASE_CAP_CENTS` in one place is fine while changing the helper contract silently diverges.
- **`seasonIncomeCents` in every result is stale by one call.** `const seasonIncomeCents = prior?.incomeCents ?? 0` at `finance.ts:1854` is computed before `recordedCents` is applied and returned unchanged at `:1926` and `:2069`. Probe B1: call 1 reports `0` while the seam already holds `6000`; call 2 reports `6000` while the seam is still `6000`; call 3 reports `6000` while the seam is `15000`. An agent computing headroom from the response is systematically one call behind.
- **Owner-hour capacity is a hardcoded 12 hours.** `OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (`finance.ts:98`) exceeds the documented sustainable 10 hours (`SUSTAINABLE_DAILY_HOURS` in `wellbeing-system.ts:12`). The conflict check at `:1812-1823` reads only the binary `ownerInjury.unavailable`; it ignores daily `workedHoursToday`, fatigue, and duty load from `lat.md/community-welfare.md#Owner work capacity`. Probe K2 accepted `ownerHours: 8` with an 8-hour off-farm job.
- **Night cap is unreachable** (see stage 3): `cappedAncillaryIncomeCents(10000,'night')` returns `3000` (probe A0) but no live call can pass `night`.

## Fix

1. Pass `phaseAncillaryCapCents(phase)` as the `capCents` argument at `finance.ts:1833` (and have `cappedAncillaryIncomeCents` become the single clipping step only if the two-step design is intentional).
2. Recompute `seasonIncomeCents` after `recordedCents` is known: `const seasonIncomeCents = (prior?.incomeCents ?? 0) + recordedCents;`, and return `remainingPhaseCapCents = Math.max(0, capCents - (alreadyRecorded + recordedCents))`.
3. Derive owner-hour capacity from wellbeing (e.g. `SUSTAINABLE_DAILY_HOURS - workedHoursToday`, clamped by `isOwnerUnavailable`) instead of the constant 12, and publish the derived number in the result and observation.
4. Replace the stale `@intentional-unwired` header comment with an accurate statement of the live call chain.

## Evidence citations

`src/farmbench/engine/ancillary-income.ts:1-186`; `src/farmbench/tools/registry/finance.ts:5-13`, `:98`, `:1812-1854`, `:1900-1912`, `:2057-2073`; `src/farmbench/engine/wellbeing-system.ts:12`; probes `A0`, `B1`, `K2`.
