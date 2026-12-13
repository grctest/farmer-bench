# Custom-hire operator - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** neighbour custom-work offers are published from state, quoted and accepted through engine-owned terms with unconditional owner-hour checks, season/phase caps and idempotency; ancillary income has its own capped path; contractor bookings are settled by Night. The prior High `F26-01` is fixed (ordered operation preserved). Two Low items remain. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/26-custom-hire-operator-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior F26-01/F26-02 leads); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-capital.md](stage-2-capital.md) | Capital and fleet |
| [stage-3-booking.md](stage-3-booking.md) | Booking |
| [stage-4-delivery.md](stage-4-delivery.md) | Delivery |
| [stage-5-revenue.md](stage-5-revenue.md) | Revenue |
| [stage-6-standing.md](stage-6-standing.md) | Standing |
| [stage-7-profit.md](stage-7-profit.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 open (prior F26-01 verified resolved) |
| Medium | 0 |
| Low | 2 |

Findings: `F26-02` (carried, still present: no hand-written schema/fallback for the two custom-job tools) and `F26-A` (field-effect lookup uses the prefixed client id while the adjacent standing path strips it).

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
