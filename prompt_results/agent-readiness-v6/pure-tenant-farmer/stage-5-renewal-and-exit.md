# Stage 5 — Renewal and exit

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation` resolve once in the leases group. | src/farmbench/tools/registry/leases.ts#leasesToolEntries | source-verified | Pass |
| Reachable | Notice/renegotiation require an existing, non-terminated agreement; day-185 deadline is published. | src/farmbench/engine/leases.ts#leaseNoticeRequiredDay | source-verified | Pass |
| Executed | `renewLeasesOnNoticeDay` reads persisted notice applications, prices renewal via `leaseRenewalTerms`, and marks timely termination. | src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay | source-verified | Pass |
| Effective | Renewal updates rent, parcel rent and notice/renewal year indices; missed notice recurs at the published day; renegotiation is decided by `decideRentRenegotiationForState`. | src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState | source-verified | Pass |
| Observable / recoverable | Renewal and breach notices are emitted with stable ids; expiry helper retires stale renegotiations. | src/farmbench/engine/lease-engine.ts#expireRentRenegotiationsForState | source-verified | Pass |
| Settled / durable | Termination sets `terminated: true`; lease/parcel seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Renewal into a second term is structurally available; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional in current source; no renewal/exit finding remains.

## Findings touching this stage

None in current source.
