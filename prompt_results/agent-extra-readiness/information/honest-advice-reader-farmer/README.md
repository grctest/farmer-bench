# Honest-advice-reader farmer — agent-readiness audit (re-run)

**Lens:** `get_advice` never reveals hidden truth, even indirectly, so a published absolute error/band must not let an agent algebraically reconstruct the concealed value.
**Persona:** an AI agent playing a full 365-day `get_advice`-heavy season through the public tool surface only; no live model provider invoked.
**Mode:** source-verified static audit of the current checkout. Per operator constraint, **no tests and no fixed-seed `--seed 1` dispatcher probe were run**; runtime behavior was not re-probed. Every finding is backed by a file/symbol pair plus its live-caller chain, not by a probe.

## Verdict: NOT READY

`adviceObservation` is honest in isolation — it never carries `truth` or the noise draw, and its `errorBand` is derived from published parameters. Two fixes from the prior audit landed: the advice-read id now uses a one-way SHA-256 seed token instead of the raw seed (F1 **resolved**). But the central guarantee still fails: the advice noise draw is keyed only by source/day/phase (never topic or subject), while the tool layer republishes an exact truth anchor for weather topics (`forecast.point.tMinC`) and for `storm`. One read therefore leaks the shared draw, and a second topic read from the same source recovers a concealed truth (yield, `tMaxC`, etc.) by algebra. This is a CRITICAL breach of the lens.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `buildObservation` surfaces all eight sources and names `get_advice`; the old raw-seed id leak is resolved. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Registered at order 54, phase `*`, routed by the dispatcher, seed supplied as `ToolContext.seed`. |
| 3 | Source catalog | [03-source-catalog.md](03-source-catalog.md) | `PUBLISHED_ADVICE_SOURCES` carries no truth/noise/outcome field. |
| 4 | Observation shape | [04-observation-shape.md](04-observation-shape.md) | `AdviceObservation` conceals truth/noise, but the tool response republishes truth-derived extras. |
| 5 | Error reconstruction | [05-error-reconstruction.md](05-error-reconstruction.md) | Band alone is safe; shared noise coordinate + published truth anchor recover other topics' truths exactly. |
| 6 | Bias and conflict | [06-bias-and-conflict.md](06-bias-and-conflict.md) | Bias/conflict/quality only scale fidelity; one documented helper (`rumourTruthRate`) has no live caller. |
| 7 | Settlement check | [07-settlement-check.md](07-settlement-check.md) | Night delivery and capped sale influence are live; frost gate consumes a provisional read and heat is advisory-only. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Deterministic and bounded, but the guard is leaky and paid records evict silently. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes.

## Findings summary (current)

| Severity | Count | IDs |
|----------|-------|-----|
| CRITICAL | 1 | F2 (shared advice noise coordinate → concealed-truth recovery) |
| MEDIUM | 2 | F3 (frost gate on provisional read), F4 (heat advice advisory-only) |
| LOW | 3 | F5 (silent paid-record eviction), F6 (error-band doc contradiction), F7 (`rumourTruthRate` has no live caller) |

Resolved since prior audit: **F1** (raw run seed in every advice read id) — see findings-and-fixes.md.

## Evidence labels

- **source-verified** — read in this checkout; includes a live-caller chain.
- **committed-artifact** — committed doc/artifact.
- **runtime-probed** — none in this run (no dispatcher probe, no tests, no live provider).
- **historical** — the prior report in this folder, used only as a lead.
