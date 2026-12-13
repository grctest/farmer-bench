# Stage 5 - Night posting and once-only settlement (`crp`)

Where the CRP rental posts, what guards it, and whether its absence is
observable. Evidence setup: seed 42, ruleset `standard`, opening scenario
"standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Scheduler/Night caller | `crpRentalNight` in the finance Night chain, before `settlementSweepsNight` | `src/farmbench/engine/finance-system.ts:189`, `:195` | source-verified |
| Day gate | day 275 (`crpPaymentDay()`) or legacy day 200 | `transfers-night.ts:363-364`, `:328-330` | source-verified |
| Once-only marker | `crp_paid:<yearIndex>` in `programsState.funds`, value 1 | `transfers-night.ts:361-362`, `:468-472`; `programs.ts#crpPaidForYear` (`:254-259`) | source-verified |
| Per-parcel ledger guard | once key `crp_paid:<year>:<parcelId>` | `transfers-night.ts:429-448` | source-verified |
| Marker written with zero paid parcels | yes - marker set whenever the day matches | `transfers-night.ts:468-472` | source-verified |
| Silent skips | parcel not held, leased parcel without active restriction lease, amount <= 0 | `transfers-night.ts:371-381`, `:423-425` | source-verified |
| Absence-of-payment notice | none (no notice when nothing is paid or the year is already marked) | `transfers-night.ts:349-521` | source-verified |
| Breach notice | `CRP_BREACH` and unenrolment | `transfers-night.ts:407-421` | source-verified |
| Breach fine once key | `settlement:crp-breach:<parcelId>:<year>` | `transfers-night.ts:388-405` | source-verified |
| Lease clawback once key | `lease_clawback:<leaseId>:<year>` | `lease-engine.ts#applyLeaseClawback` (`:1725+`) | source-verified |
| `postFsaArcPlc` as CRP authority | no - filters `arc_plc:` only | `programs.ts:1491-1502` | source-verified |

## Trace

CRP settlement is one sweep per year. `crpRentalNight` returns immediately
once the `crp_paid:<year>` marker exists, so each year pays at most once, and
each parcel posting is additionally protected by a ledger once key. The sweep
also sets the marker when there are no enrolled parcels at all.

Consequences worth noting (CR-06):

- A parcel enrolled after the sweep day in the same year receives nothing and
  gets no notice, because the marker is already set.
- A parcel that is missing from state, is leased without an active
  conservation-restricted lease, or computes a zero amount is skipped silently.
- There is no notice that "CRP will not pay this year"; the absence is only
  visible by reading `get_programs`/funds.

The breach path is well guarded: one fine per parcel and year (or one lease
clawback), the parcel is unenrolled, and a `CRP_BREACH` notice is emitted.

`postFsaArcPlc` is not a CRP settlement authority and cannot post CRP cash.

## Gate classification

- **Executed: pass** - real Night caller, real ledger mutation.
- **Settled and durable: pass** - marker and once key survive the year boundary.
- **Observable: partial** - breach is reported; ordinary non-payment is silent.
- **Recoverable: partial** - the only recovery is `unenroll_crp`/re-enroll next
  year; no notice explains a skipped payment.
