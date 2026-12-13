# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that publication is gated, or is the gate cosmetic?

## Intended contract

`lat.md/validity.md#Publication gates`: the gate consumes evidence from a scored run, and `validityReleaseReport` turns results into a publish/no-publish decision with evidence text. `lat.md/validity-evidence.md#Baselines`: the committed reference year records NAV, profit and hashes for three fixed seeds.

## What works

- The publication decision is observable: `farmbench validity`/`publish` print the full `PublicationGateResult` including `report.results` (per-gate id, name, pass, evidence), `verifierResults`, `evidenceComplete` and `reason` (`src/farmbench/validity/publish-gate.ts:27-43,105-126`).
- A fixed-seed scripted year is reproducible and persists an archive (stage 2), and `docs/reference/scripted-year-baseline.json` records the 365-day scripted result for seeds 1-3 (all unprofitable).
- A publication attempt with a missing verifier is observably refused by the CLI (stage 7), so the gate is not purely cosmetic at the command boundary.

## What is broken or missing for an agent

1. **The gate is not reachable end-to-end from the season.** The fixed-seed run produces a run archive, but no command assembles V1-V5/V8 from it, and the release collection path cannot pass V1/V3/V6 (stages 2-3). The observable end state for an operator is "release blocked", not "publication gated by verified evidence".
2. **Publication has no settlement.** `farmbench publish` emits no artifact (stage 7), so no leaderboard row, season entry or file is created or withheld; the decision exists only in stdout. An agent cannot observe a settlement effect.
3. **The evidence text can be satisfied by claims.** V5's `viable`, V8's `waived` and V2/V4/V7 booleans are caller-supplied (stage 4), so a hand-authored evidence file can turn gates green without a run. Only V1/V3/V9/V13 are recomputed.
4. **Runtime not re-probed.** Per the batch rules no dispatcher probe was run, so no statement is made about wall-clock behaviour of a 365-day season here.

## How to fix

- Add an operator command that assembles V1-V5/V8 from a completed season's manifest, archives and reference run, so the gate consumes a real season instead of hand-authored JSON.
- Implement a real publication sink (leaderboard/season entry) so `allowed` has an observable settlement effect, or explicitly scope FarmBench publication as decision-only in the docs.
- Replace caller-claimed booleans in V2/V4/V5/V7/V8 with recomputed evidence.

## Evidence class

Source-verified. Runtime not re-probed.
