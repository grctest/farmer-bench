# Colostrum-and-neonatal farmer — agentic readiness audit

Narrow strategy: a **newborn specialist** whose edge is the first hours
(colostrum inside the window, balanced minerals, safe copper) so calves and lambs
survive to weaning. This audit asks whether that neonatal tech tree works
end-to-end through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The colostrum window and
  mortality coupling, mineral balancing, copper-toxicity withdrawal, dystocia
  risk and sale-withdrawal gates are implemented and source-traced. The one
  source-verified hole is economic: feeding colostrum moves reserve/fed counts
  but posts no ledger entry and consumes no replacer lot (CN-D).
- **Economic result: Not verifiable.** No fixed-seed 365-day run was re-probed.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current ruleset |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Livestock detail | standard (herd); `realism_v1` cohort/individual where noted |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Status |
| --- | --- | --- |
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Source-supported |
| 2 | [stage-2-colostrum.md](stage-2-colostrum.md) | Partial (no cash trace) |
| 3 | [stage-3-minerals.md](stage-3-minerals.md) | Implemented |
| 4 | [stage-4-copper-safety.md](stage-4-copper-safety.md) | Implemented |
| 5 | [stage-5-dystocia.md](stage-5-dystocia.md) | Implemented |
| 6 | [stage-6-survival-accounting.md](stage-6-survival-accounting.md) | Implemented |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Economic not established |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

Claims are labelled **source-verified**, **committed-artifact**,
**runtime-probed** or **historical**. Nothing here is runtime-probed.

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional** (technical
support still partial; economics still not verifiable). Findings: 1
confirmed (CN-D), 0 corrected, 0 invalidated, 1 new (NEW-01, Low). Current counts:
0 Critical / 0 High / 1 Medium / 1 Low. See
[findings-and-fixes.md](findings-and-fixes.md).
