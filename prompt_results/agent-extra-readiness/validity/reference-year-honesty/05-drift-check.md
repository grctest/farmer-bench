# 05 — Drift check: which recorded fields are actually compared?

## Source trace (`source-verified`)

`scripts/check-reference-year.ts` is the evidence path. It:

1. Reads the committed artifact with `readReferenceArtifact()` (`:116`).
2. Recomputes attempts with `computeReferenceAttempts()` (`:119`) in full mode, or `boundedReferenceAttempts(seedLimit, await referenceYears())` (`:123`) in partial mode.
3. Compares `years` (`:150-154`) and the attempt count (`:156-158`).
4. For each recomputed attempt, looks up the recorded row by seed (`:169-179`) and compares **all seven fields**:
   - `finalHash` (`:183-187`) — fails on drift,
   - `profitable` (`:191-195`) — fails on drift,
   - `outcome` (`:199-203`) — fails on drift,
   - `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` (`:205-220`) — fails on drift with `"<field> drift for seed <n>: recorded != recomputed"`.
5. Compares the mechanic-scenario block: `finalHash`, `ledgerBalanced`, `targetValueFlowCents`, `outcome`, `core`, opening/terminal NAV and profit (`:299-390`), and applies the committed score band to the fresh ratio (`:355-372`).
6. Recomputes all 120 lens counterfactuals and fails on any drift (`recordDrift` over `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, `pass`) and on a non-positive delta (`assertLensCounterfactualDelta`, `:407-425`).
7. In full mode, reads `lat.md/validity-evidence.md` and requires it to contain the published profit text (`:238-259`); partial mode skips this cross-prose check.
8. Prints every problem to stderr and exits 1 (`:432-440`); on success prints `Reference year verified (…)` or the partial notice.

There is **no minimum-profit floor**: the only profitability check is `profitabilityFloorProblems` applied to the recomputed attempt (`:164-168`), plus the `recorded['profitable'] !== attempt.profitable` drift compare.

## What gets compared (attempt level)

| Field | Compared? | Fail mode |
|---|---|---|
| `finalHash` | yes (`:186`) | `finalHash drift` |
| `outcome` | yes (`:202`) | `outcome drift` |
| `openingNavCents` | yes (`:206`) | `openingNavCents drift` |
| `terminalNavCents` | yes (`:207`) | `terminalNavCents drift` |
| `profitCents` | yes (`:208`) | `profitCents drift` |
| `harvestedCropLots` | yes (`:209`) | `harvestedCropLots drift` |
| `profitable` | yes (`:194`) | `profitability drift` |
| `years`, attempt set | yes | `years` mismatch / `attempt set is missing or malformed` |
| `ruleset`, `difficulty`, `artifactHash` | **no** | — |
| `harvestedCropLots` discrimination | recorded, but structurally `0` on all seeds | docs admit it is not yet discriminating |

## Observable settlement

- Full check exit 0 = pass; exit 1 = fail with a problem list. `--explain` also emits a JSON `reference-year-diff`.
- `check-reference-year.ts` does not write the artifact (`bun run reference:year` does).
- The verdict is a release command step (`reference-check`, `scripts/release.ts:188`), not a validity-gate input: `scripts/validity-gates.ts` never invokes this script.

## Observed current state (`runtime-probed`)

The committed artifact does **not** currently match the driver. `probes/probe-recompute.seed1.out` and `probes/probe-drift-check.seed1.out` show the verbatim comparison block exiting 1 with:

- `finalHash drift for seed 1`
- `openingNavCents drift for seed 1: 35110638 != 22178500`
- `terminalNavCents drift for seed 1: 12064668 != 9068938`
- `profitCents drift for seed 1: -23045970 != -13109562`

So `reference:check` is expected to be red on this tree until the artifact is regenerated (F0).

## Finding

- **F1 (medium):** `harvestedCropLots` is compared but is `0` for every committed seed, so it cannot discriminate drift on its own (documented in `lat.md/validity-evidence.md#Baselines`). The check is honest, but the coverage is thinner than the field list implies.
- **F2 (medium):** `scripts/check-reference-year.ts` applies `profitabilityFloorProblems` to **recomputed** attempts, where `profitable` is defined as `profitCents > 0`, so the 1-cent floor helper can never fire. The honest comparison that actually catches a dishonest flag is `recorded['profitable'] !== attempt.profitable`. See 07.

