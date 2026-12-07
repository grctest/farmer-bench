# Stage 2 — Agritourism

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tool: `offer_agritourism`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Registration | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (order 130) | source-verified | One entry; offering id validated. |
| Offering ids | `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` | source-verified | `isAgritourismOffering` gate. |
| Season | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (449-454) | source-verified | `OUT_OF_SEASON`. |
| Policy prerequisite | same (455-462) + `nonCropCoverageForAgritourism` | source-verified | `INSURANCE_REQUIRED` with `enablingTool: enroll_non_crop_policy` above head threshold. |
| Daily headcount | same (463-496) | source-verified | Day cap + owner-hour cap; `CAPACITY_EXCEEDED` with booked totals. |
| Duplicate events | same (497-499) | source-verified | Bounded `MAX_AGRITOURISM_EVENTS`. |
| Standing-scaled gross | same (500-504) | source-verified | Standing factor clipped [0.8, 1.2]. |
| Labour posting | same (505-536) | source-verified | `custom_work`/`cash` debit plus revenue `cash`/`other_income`. |
| Rejection recovery | codes `OUT_OF_SEASON`, `INSURANCE_REQUIRED`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS` | source-verified | Specific, non-destructive. |

## Trace

- Exposed: one entry; schema admits `offeringId/offering_id`, `heads`.
- Reachable: season, policy and capacity gates disclosed with enabling tools.
- Executed: handler posts two balanced ledger entries and appends an event record.
- Effective: revenue derives from the offering price × heads × standing, not caller.
- Observable: rejection data includes booked heads/hours and max.
- Settled: cash updated from ledger balance; event persisted in `diversified.events`.

## Verdict

**Fully functional (source-supported).** Agritourism is gated, priced and balanced. Runtime not re-probed.
