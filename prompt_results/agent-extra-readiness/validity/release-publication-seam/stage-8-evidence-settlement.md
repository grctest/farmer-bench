# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that publication is gated by V1-V9
and sufficient dominance, or is the seam cosmetic?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | Season run -> report; release -> `validity:gates --collect` -> `publish`. |
| Registration/availability | Release path fully wired; season report path not wired to validity. |
| Handler | `validityReleaseReport` + `productionVerifiersSatisfied` (`validity-gates.ts:665-668`). |
| Engine mutation | Season state settles normally. |
| Scheduler/Night caller | Release workflow. |
| Persisted state/invariants | `publishable` gates `dist/release.json` (`release.ts:460-467`). |
| Observation/alert | Publish CLI exits 2 on refusal (`cli.ts:280-285`). |
| Ledger/NAV | NAV audited in the report; not tied to validity. |
| Source symbol | `scripts/release.ts#runReleaseWorkflow`, `src/farmbench/season/reports.ts#writeSeasonReport` |
| Evidence class | source-verified |

## Trace

For the **release artifact** the seam is real: collection must be `publishable`, verifiers are
recomputed, and a failing gate blocks `dist/release.json`. For the **season report** the seam
is cosmetic: no validity is attached, so a 365-day season can write an ungated report. Runtime
not re-probed; no season was executed.

One further caveat on the publish CLI: on approval it prints `emitted: false`
(`cli.ts:287-299`) - it is a decision, not an artifact emitter; the release script writes the
artifact separately.

## Result

Partially functional. Findings RPS-01, RPS-02, RPS-04.
