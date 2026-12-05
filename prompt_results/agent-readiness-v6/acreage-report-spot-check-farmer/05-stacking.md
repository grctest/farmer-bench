# Stage 5 — Stacking

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `apply_grant` (`programId`, `answers.election/crop/filedAcres`) `tools/registry/programs.ts:296,722-741` | order 24, phase `M/A/E`, domain programs (`286-289`); declared schema via `schemaWithExtraArgs` (`292-295`) | Election crops restricted to `corn\|soybean\|winter_wheat` (`735-741`) | — | — | source-verified | Pass |
| Executed | Same-kind re-election: key filtered out before check (`835-841`) ⇒ idempotent key append (`850`); opposite kind same crop: `programStackingConflict` election branch crop-equal & kind-different (`programs.ts:83-90`) ⇒ rejection | — | `stackableApplications` excludes bookkeeping prefixes `acreage_report:, fsa_paid:, fsa_election_day:, fsa_acreage_day:, program_doc:, program_docs_closed:, filed:, applied:, compliance_penalized:, certification_audited:, eqip_preapproval:` (`programs.ts:177-203`) — verified in live handler | Rejection `PROGRAM_CONFLICT` with `conflictsWith: applications` (all apps, unfiltered — noisy) (`843-848`) | State unchanged on eligibility (`815-833`) and stacking rejection — non-destructive verified | source-verified | Pass (conflict logic) |
| Effective | `normalizeProgramId` maps `arc_plc:ARC:*→arc`, `PLC→plc` (`programs.ts:54-63`); conflict set includes `arc:plc, crp:arc/plc, eqip:crp` (`94-105`); identical normalized ids conflict (`93`) | — | Signup-basis eligibility fakes days (`804-808`: enrolled=30, report=137 when in window w/o report) before stacking | — | — | source-verified | Partial (91-A01/A06) |
| Durable | Election key `arc_plc:<KIND>:<crop>` has **no year** (`834`); election-day key is per-year (`858`) | — | `postFsaArcPlc` pays every year from yearless key (stage 07); stacking check runs over full history, so a year-0 ARC election still conflicts with a later CRP enrollment via normalized `arc` | — | No expiry | source-verified | Partial (91-A09) |
| Observable/recoverable | Correction path: elect opposite kind is rejected with state intact; agent can simply not elect — no un-elect tool found in programs registry slice read | — | Duplicate ARC+PLC keys both present (if somehow written) ⇒ Night pays first in list, second skipped by `fsa_paid:<year>:<crop>` (`programs.ts:1418-1419`) silently | No notice for skipped second election | One payment per crop-year enforced | source-verified | Partial |

## Trace

`apply_grant` → crop/election validation → window gate (stage 01) → `fsaEligibility` → `programStackingAllowed([...stackable, key])` (`programs.ts:108-115`, pairwise) → append key + election-day marker. CRP is redirected to `enroll_crp` with `UNSUPPORTED` (`programs.ts:300-325` in source listing) rather than stacked through this tool. Bookkeeping-prefix filtering is present in the live handler (not just the pure helper) — prompt §4 concern resolved source-side.

Findings: 91-A09 (yearless persistence), plus 91-A01.
