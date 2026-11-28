# Stage 2 — Eligibility and enrolment

Verifies gates and the no-post-on-reject path.

| Claim | Evidence | Class |
|---|---|---|
| Eligibility function live | `engine/programs.ts#fsaEligibility:168-200` (enrolment, acreage, base acres, AGI, conservation) | source-verified |
| Called by tool | `tools/registry/programs.ts#apply_grant:663-689` | source-verified |
| Rejection posts nothing | ineligible returns `state` unchanged with reasons (`:675-689`) | source-verified |
| Election keyed and stacked | `arc_plc:<ARC|PLC>:<crop>` + `fsa_election_day:` (`:690-746`); `programStackingAllowed` (`:691-704`) | source-verified |
| Signup window | `fsaSignupOpen` + legacy day-30 (`:605-621`) | source-verified |

**Trace:** `apply_grant` → `fsaEligibility` → `programStackingAllowed` → `programsState.applications[]`; no ledger mutation on reject.
**Verdict:** PASS.
