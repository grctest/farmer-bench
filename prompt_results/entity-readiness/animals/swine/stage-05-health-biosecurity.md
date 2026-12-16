# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat/vaccinate; quarantine; vet | source-verified | pass |
| Reachable | `quarantine_herd` (14-day default, clamped to 90) blocks sale outlets until the persisted deadline | source-verified | pass |
| Executed | `advanceHerdDisease`; `SWINE_REPORTABLE_PATHOGENS = ['asf','prrs']` in `livestock-reportable.ts` | source-verified | pass |
| Effective | ASF/PRRS standstill radius is state-derived and blocks movement; `livestockSaleGate` publishes `STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK` | source-verified | pass |
| Observable | Trace-back radius published for ASF/PRRS orders | source-verified | pass |
| Settled | Caller clear-flags cannot shorten the standstill (only natural/verified path) | source-verified | pass |

**Verdict.** Partial: the reportable-disease lock is live at source; its 30-day survival across ticks was not executed. `feedHazardHealthFactor` prices contaminated feed.
