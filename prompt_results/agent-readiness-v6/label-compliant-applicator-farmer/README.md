# Label-compliant applicator farmer — audit index

Narrow-strategy audit of the **label gate**: can an AI agent run a never-rejected spray program for a full 365-day season through the public tool surface, checking rate, crop, stage, buffer, drift, pollinator, re-entry and resistance rules before every application?

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current source tree (no run config override) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** (no dispatcher probe authorized; no `bun test`, no check chain, no model provider, no lat CLI) |

Evidence labels: **source-verified** (file:line), **committed-artifact**, **runtime-probed**, **historical**. This audit is source-only; it can prove a defect or impossibility, not runtime success.

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support:** partially functional. Label data, per-zone gates, rejection pricing, REI closure and drift consequences exist and are wired, but the activation-time label re-check trusts caller timing values and the default label policy is stricter than the documented standard path.
- **Economic viability:** **not verifiable** from source. No fixed-seed run was executed, so no claim is made that the label-clean program is profitable.

## Enhancement pass

Re-verified against current source: 5 original findings -> 4 confirmed, 1 corrected (L-D examples), 0 invalidated; 1 new finding (NEW-01, Medium: annual rate cap not reserved by queued orders). Verdict unchanged.

## Document index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 | [Orientation](stage-1-orientation.md) | Fully functional |
| 2 | [Label table](stage-2-label-table.md) | Partially functional |
| 3 | [Gate checks](stage-3-gate-checks.md) | Partially functional |
| 4 | [Zone blocks](stage-4-zone-blocks.md) | Partially functional |
| 5 | [Rejection taxonomy](stage-5-rejection-taxonomy.md) | Partially functional |
| 6 | [Consequences](stage-6-consequences.md) | Partially functional |
| 7 | [Profit and repeatability](stage-7-profit-repeatability.md) | Not verifiable |
| — | [Findings and fixes](findings-and-fixes.md) | 5 -> 6 findings |
| — | [Verification](verification.md) | source-only |

## Finding counts

Critical 0 · High 1 · Medium 2 -> 3 · Low 2 (enhancement pass added NEW-01).
