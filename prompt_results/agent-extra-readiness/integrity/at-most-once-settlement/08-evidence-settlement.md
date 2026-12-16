# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## What works

- Both paths are deterministic and share one marker and one once-key, so a replay of either order converges to one posting.
- The status/NAV read uses the same settled predicate (`scoring.ts` line 288 and `ecosystem-markets.ts#ecosystemNavCents` count only verified records net of fees), so a settled record is not double-counted in NAV.

## What is broken or missing

- No committed artifact records the dual-path outcome; the conclusion is source-verified reasoning. A runtime probe was not possible: the Bun runtime is absent from this environment.

## Evidence

- Source-verified: settlement paths and NAV read. Committed-artifact: no dual-path probe in `docs/reference`.
