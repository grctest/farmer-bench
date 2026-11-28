# Stage 5 — Reachability

**Verdict:** Fully functional. Enrollment and verification are exposed with deadlines/enabling tools, and a second season re-enrolls without carrying payment forward.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Enrollment tools | `src/farmbench/tools/registry/advanced-systems.ts:1385`; `src/farmbench/tools/registry/programs.ts#programsToolEntries:776` | source-verified | pass |
| Verification tool | `advanced-systems.ts:1514` | source-verified | pass |
| Deadlines / enabling tools | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool:2318`; named deadlines in observation | source-verified | pass |
| Season re-enrollment | `ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason:286` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per public name; annual and season enrollment paths are distinct, no shadowing found.
- **Reachable:** requires eligible field/crop/acres and registry fee; deadlines disclosed via observation.
- **Executed:** handlers call enrolled-record builders and the state-backed verifier.
- **Effective:** state-derived eligibility/payment; a new season requires new evidence and does not inherit a prior payment.
- **Observable/recoverable:** `get_ecosystem_markets` and alerts disclose status/deadlines; rejections are specific.
- **Settled/durable:** fees post once; unique record ids; snapshots survive ticks/year.
- **Repeatable/economical:** second-season path works; evidence-authority defects are F101-01/02/03.
- No new finding in this stage.
