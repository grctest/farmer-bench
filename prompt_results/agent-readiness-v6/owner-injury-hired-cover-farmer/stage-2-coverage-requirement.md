# Stage 2 — Coverage requirement

**Verdict:** Not functional (advertised capability dead). `requiredHiredCoverageShare` converts missing owner hours into a number, but no live caller uses it, so no hiring obligation or enabling tool is surfaced to the agent (F107-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Coverage-share calculator | `src/farmbench/engine/owner-lifecycle.ts#requiredHiredCoverageShare:165` | source-verified | defined |
| No callers in source | `grep requiredHiredCoverageShare src/` → only definition | source-verified | **F107-01** |
| Owner labor factor | `owner-lifecycle.ts#ownerLaborFactor:155` (consumed by `ownerWorkOutcome`) | source-verified | pass |
| No obligation notice/enabling tool | no coverage notice derived from injury/lifecycle | source-verified | **F107-01** |

## Complete trace

- **Exposed:** no public tool calls the calculator; no coverage-share field in observation.
- **Reachable:** not reachable — the helper is never invoked from a handler or night system.
- **Executed:** owner hours still fall via `ownerWorkOutcome`, but the missing-share obligation is never computed into state.
- **Effective:** the documented "forces hired or custom-hire coverage" effect (`owner-lifecycle.ts:84-86`) has no state consequence.
- **Observable/recoverable:** no specific rejection code or enabling tool tells the agent how many hours to replace.
- **Settled/durable:** n/a.
- **Repeatable/economical:** n/a.
- **Finding link:** F107-01.

## Renewal (current source)

Renewed 2026-11-30: F107-01 open — `requiredHiredCoverageShare` has no live caller or enabling tool. Current symbols: `advanceOwnerWellbeingTick`, `rollOwnerInjury`, `requiredHiredCoverageShare` (0 callers), `ownerWorkOutcome`. Historical stage analysis above is retained.
