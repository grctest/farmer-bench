# Stage: permanence clawback and NAV truth

Path: verify and sell credits, then exit before the permanence window. Design
authority: `lat.md/marketing-channels.md#Ecosystem markets`,
`lat.md/scoring.md#NAV and outcomes`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `get_ecosystem_markets` reports `navCents` and `pendingClawbackCents` per record (`src/farmbench/tools/registry/advanced-systems.ts:265-291`). |
| Reachable | yes | `ecosystemPermanenceClawback` at `src/farmbench/engine/ecosystem-markets.ts:784`. |
| Executed | yes (source) | Cancel path `cancelEcosystemEnrollmentRecord` (`:600-619`); pending projection `ecosystemPendingClawbackCents` (`:835-847`). |
| Effective | yes for cancellation | Early exit returns `clawbackCents = paid × 2`, `status:'cancelled'`, `reason:'permanence_breach'` (`:793-806`); cancelled records are excluded from NAV by `ecosystemNavCents` (`:772-780`). |
| Observable/recoverable | partial | Pending clawback is shown in the ecosystem status tool, but not in the main observation (F1). |
| Settled/durable | yes | Record status and credits are persisted. |
| Repeatable/economical | partial | NAV includes verified records with a pending clawback (F3). |

## Per-stage trace

- Engine: `#ecosystemPermanenceClawback`, `#ecosystemNavCents`,
  `#ecosystemPendingClawbackCents`, `#cancelEcosystemEnrollmentRecord`.
- NAV fold: `src/farmbench/engine/scoring.ts:155` →
  `ecosystemCreditsNavCents` (`ecosystem-markets.ts:581-598`), which sums
  `ecosystemNavCents` for verified, unsettled records.
- Permanence years come from the record (`permanenceYears`), clamped to the
  contract term at enrolment (`:188`, `:192`).
- Source symbol: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`.
- Evidence class: source-verified.

## Assessment

Clawback on cancellation is correct and NAV drops the cancelled lot. Two
weaknesses: no pre-enrolment disclosure (F1) and pending clawback not netted
against NAV (F3).
