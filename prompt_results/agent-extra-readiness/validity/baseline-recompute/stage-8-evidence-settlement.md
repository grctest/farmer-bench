# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that baselines were recomputed, or is the supplied evidence authoritative?

## Trace

- The recompute gate emits a `BaselineReleaseGate` with `baselineIds` and `failures`; it is embedded in the validity evidence collection output as `baselineGate` (`scripts/validity-gates.ts:669-681`).
- It is also recorded in the release collection artifact and checked before golden (`scripts/release.ts:140-157`).
- The committed reference artifact `docs/reference/scripted-year-baseline.json` records deterministic 365-day results for three fixed seeds and is separately recomputed by `scripts/check-reference-year.ts` (`lat.md/validity-evidence.md:11`).

## Assessment

Evidence is observable (mismatch strings carry both supplied and recomputed values) and the rerun is authoritative on the release path. The 365-day season is the default horizon, so the fixed setup matches. Nothing is settled into farm state; this is release evidence only.

## Gate

Repeatable and economical relative to the release cadence. Runtime not re-probed.
Evidence class: source-verified.
