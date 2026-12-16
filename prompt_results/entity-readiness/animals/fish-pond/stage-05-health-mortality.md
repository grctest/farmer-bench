# Stage 5 - Health, mortality and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `treat_fish_pond`, `repair_fish_pond`, `aerate_fish_pond` | source-verified | pass |
| Reachable | Pond state tools in the aquaculture group | source-verified | pass |
| Executed | `advanceAquacultureNight` carries disease pressure into health and mortality; weekly mortality 0.005 (brief) | source-verified (path) / historical (rate) | partial |
| Effective | Count never goes negative (state invariant) | source-verified | pass |
| Observable | `POND_MORTALITY`, `POND_HEALTH_ALERT` notices | source-verified | pass |
| Settled | Paid care is charged once; a second same-day care attempt returns `ALREADY_CARED` | source-verified | pass |

**Verdict.** Partial: FP-04 (no named pond disease model behind the numeric pressure and paid treat visit) remains open.
