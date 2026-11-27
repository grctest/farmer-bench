# Stage 8 — Evidence and settlement

**Verdict: PARTIAL.** The report exposes both verdicts, but the V8 evidence supplied to publication contains only the band path, and no fixed-seed season evidence was obtainable here.

**Doc intent.** Prompt: "does a fixed-seed 365-day year produce observable evidence that both release paths agree, or is one advisory?"

**Source-verified.** `--evidence-out` writes `{ v8: { metrics, documented, accepted, rejected } }` from `calibrationEvidence(acceptanceResults, CALIBRATION_DEVIATION_REVIEWS)` (`scripts/calibration-report.ts:1102-1105,1177-1190`) — no registry claims and no `catalogGate` verdict. `evaluatePublicationGate` consumes `ValidityEvidence` with `v8?: { metrics }` (`src/farmbench/validity/gates.ts:162,476-497`), so the registry path cannot affect the publication gate at all. `RELEASE_COMMANDS` omits the report (F-05-04).

**Runtime-probed.** Only the exported gate functions were probed under Node 26; no `--seed 1` season, no `bun run calibration:report`, no CLI release (bun absent).

**Agent impact.** One path is effectively advisory to publication: a registry-blocked season could still pass V8 if the band path is green, and vice versa.

**Fix.** Emit a combined verdict (both gates plus an agreement flag) into V8 evidence and wire it into the release gate.
