# Verification

## Environment and method

- Workspace: `/workspace/farmer-bench` only.
- Mode: unattended, source-only audit. No app run, dispatcher probe, model
  provider, test suite or `lat check` chain (per `_rerun/RULES.md`).
- Evidence class: source-verified by reading the cited files; runtime "not
  re-probed".
- Mount health: no EIO errors on this prompt's paths.

## Sources read

- Design docs: all non-test `lat.md/*.md` plus `README.md`; most relevant here:
  [[lat.md/information-programs.md]], [[lat.md/events-markets.md]],
  [[lat.md/crops.md]], [[lat.md/scoring.md]].
- Source: `src/farmbench/engine/disaster-aid.ts`,
  `src/farmbench/engine/insurance-engine.ts`,
  `src/farmbench/engine/events-breadth.ts`,
  `src/farmbench/engine/events.ts`,
  `src/farmbench/engine/non-crop-insurance.ts`,
  `src/farmbench/engine/emergency-response.ts`,
  `src/farmbench/engine/finance/insurance-night.ts`,
  `src/farmbench/tools/registry/disaster-aid.ts`,
  `src/farmbench/tools/registry/logistics.ts` (filing tool),
  `src/farmbench/tools/registry/insurance.ts`,
  `src/farmbench/tools/registry/emergency-response.ts`,
  `src/farmbench/tools/registry/programs.ts`.

## What was verified

- No claim handler mutates crop stand yield or quality; damage is agronomic.
- `evaluateDisasterAid` requires a persisted filing, event coverage of the
  filed loss day, a 30-day notice, matching documents and acre bounds.
- `eventLossCents` is bounded by `min(1, magnitude) x min(2, compoundFactor)`.
- `scoreEventResponse` is returned as data and never posts cash.
- The recovery cap is enforced only on the aid side, keyed per field scope,
  and counts insurance only once settled.

## What was not verified

- No run was executed, so no observed state change, rejection code or score
  effect is claimed from runtime; the stage documents derive them from source.
- Exact dollar outcomes of the double-recovery path were not measured; the
  finding is a call-path/ordering analysis.

## Prior run

The older contents of this target were replaced by this fresh audit. No prior
claim was carried over without re-checking it against current source.
