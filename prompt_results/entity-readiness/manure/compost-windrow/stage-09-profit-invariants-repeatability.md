# Stage 09 — Profit, invariants and repeatability

**Stage verdict:** Technical support partial; economics not established (**source-verified** structure, **not re-probed**).

| Claim | Source | Evidence |
| --- | --- | --- |
| Mass shrink `COMPOST_FINISHED_SHARE = 0.55` carried into soil | `manure-storage.ts:807-810,885-900` | source-verified |
| Labour hours recorded (but not charged) | `:99-101,592-596,839-870` | **M-07** — source-verified |
| NAV basis includes facility cost with condition decay | `scoring-nav-helpers.ts:58`; `finance/household-night.ts:40-52` | source-verified |
| Second-season mass balance / windrow persistence | inferred from state; not probed | not re-probed |
| Fixed-seed 365-day terminal state / profitability | no authorized probe | **Not verifiable** |

**Trace:** feedstock → windrow → cure → soil amendment → ledger → NAV → year boundary. No profitability claim from a scripted reference or one seed; labour economics are not charged (M-07).

**Findings:** [M-07](../findings-and-fixes.md), [M-04](../findings-and-fixes.md), [M-05](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-05/M-06 hardcoded caps and stale table premise**. Current authority/authorities: `scoring.ts#computeNav`, `no fixed-seed facility margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
