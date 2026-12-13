# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that fairness is pinned, or is the record advisory?

## Intended contract

`lat.md/design-decisions.md#Evidence over claims`: publication requires collected artifacts, not prose assertions, and a claim that cannot be executed is not evidence.

## What works

- A fixed-seed scripted year persists a scored run with a manifest and archive (`src/farmbench/cli/commands/run.ts:92-153,307-319`).
- Attempt manifests persist `stance`, `inspectionProbability`, `modelSettings`, `promptTemplateHash` and `contextDegraded` in the scored core (`src/farmbench/season/manifests.ts:43-83`), and run provenance persists `observabilityLevel`/`perturbationProfile` (`src/farmbench/runner/run-provenance.ts:31-40`). The raw material for a fairness record exists.
- The V1 decision is observable in the CLI JSON: `report.results` includes V1 with `pass` and an evidence string (`src/farmbench/validity/gates.ts:737-742`).

## What is broken or missing for an agent

1. Nothing converts the persisted season facts into `FairnessModelEvidence`; the fairness record is advisory/hand-written, not collected from the year (stage 3).
2. The only independently recomputed value is the seed commitment, and it covers one seed, not the season's seed set (stage 3).
3. Approval has no settlement effect: `publish` emits no artifact (stage 7), so a fixed-seed year cannot observably end in a published or withheld artifact - only in a stdout decision.
4. Runtime not re-probed, so no wall-clock or gameplay claim is made about the 365-day season.

## How to fix

- Build V1 from the season manifests and provenance at season close, then feed it to `validityReleaseReport`.
- Commit to the sorted seed set.
- Give publication a real settlement sink so the 365-day result is observable end-to-end.

## Evidence class

Source-verified. Runtime not re-probed.
