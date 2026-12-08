# Ancillary-dominance guard farmer

Audit of the ancillary-income cap/dominance lens for an AI agent playing a full 365-day FarmBench season through the public tool surface.

## Overall verdict: Partially functional

The core `record_ancillary_income` path is live: it applies the phase and season caps cumulatively, posts real cash/receivables for a capped-but-accepted call, returns `OK` (never a rejection) when capped, and therefore does **not** feed the three-strike lockout. But the dominance *guard* is largely advisory, the agent cannot see phase headroom or strike status before acting, and a second live ancillary path (`accept_custom_job`) keeps its own season/phase accounting so the published ceiling is not actually global.

## Technical vs economic result

- **Technical:** cap arithmetic and ledger posting on `record_ancillary_income` are source-verified correct (`finance.ts:2578-2590`, `2744-2750`). Two paths (`record_ancillary_income`, `accept_custom_job`) each enforce their own caps instead of one shared authority.
- **Economic:** the season ceiling is bypassable by splitting income across the two paths, and the phase cap is non-cumulative on the `accept_custom_job` path. Under the fixed setup (seed 42, standard diversified farm, 365 days) this is an un-probed source-arithmetic conclusion, marked **not re-probed**.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-01-orientation.md](stage-01-orientation.md) | Partial — cap headroom/strike status not surfaced |
| 2 | [stage-02-offer-enumeration.md](stage-02-offer-enumeration.md) | Functional |
| 3 | [stage-03-dominance-guard.md](stage-03-dominance-guard.md) | Partial — advisory flag |
| 4 | [stage-04-cap-computation.md](stage-04-cap-computation.md) | Partial — not global across paths |
| 5 | [stage-05-capped-settlement.md](stage-05-capped-settlement.md) | Functional on record path |
| 6 | [stage-06-rejection-vs-cap.md](stage-06-rejection-vs-cap.md) | Functional |
| 7 | [stage-07-three-strike-lockout.md](stage-07-three-strike-lockout.md) | Functional |
| 8 | [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md) | Not verifiable (runtime not re-probed) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Fixed evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was run in this environment; runtime is **not re-probed**.

## Enhancement pass

Re-verified against current source with no runtime probe: 5 confirmed, 1 corrected (ADG-M3 scope widened to both ancillary paths), 0 invalidated, 1 new (the published `night` phase cap is unreachable). Verdict unchanged: **Partially functional.** See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).
