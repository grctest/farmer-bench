# Sorting-rasterization farmer — agent-readiness audit

Lens: deterministic order sorting, preemption and the two coverage-mask caps work as
documented. Persona: an AI agent enqueueing work at several priorities and watching masks on a
fixed-seed run through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Sorting is a deterministic total order, preemption releases the
machine, and both caps fall back to permille bands with a visible note. The "true cell mask" is
rasterized on a synthesized square field, not the field's real geometry, because the geometry
and polygon options have no live caller.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Coverage view exposes `doneRuns` and cap note. |
| 2 | Sort | [02-sort.md](02-sort.md) | Priority desc, then due/created/id, enterprise round-robin. |
| 3 | Preemption | [03-preemption.md](03-preemption.md) | Lower-priority holder is queued, stale, released. |
| 4 | Rasterization | [04-rasterization.md](04-rasterization.md) | Mask recomputed from total progress per advance. |
| 5 | Run cap | [05-run-cap.md](05-run-cap.md) | > 512 runs emits the fallback note and permille bands. |
| 6 | Cell cap | [06-cell-cap.md](06-cell-cap.md) | Grid `null` above 100000 cells; advance logs the reason. |
| 7 | Invariants | [07-invariants.md](07-invariants.md) | Sorted, non-overlapping, bounded runs enforced. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Notes reach the live effect stream; no cap-boundary test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
