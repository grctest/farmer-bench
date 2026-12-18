# Stage 5 - Drift check

Question: which recorded fields does `scripts/check-reference-year.ts` actually compare for drift?

## What the code compares

Source: `scripts/check-reference-year.ts`; committed values:
`docs/reference/scripted-year-baseline.json`.

| Artifact section | Recorded fields | Compared? | Where |
|---|---|---|---|
| top level | `kind` | yes | lines 142-144 |
| top level | `years` | yes (full mode); self-referential under `--seeds` | lines 145-150, 119 |
| top level | `attempts` array/length | yes | lines 151-153 |
| attempt | `finalHash` | yes | lines 187-194 |
| attempt | `profitable` | yes | lines 195-202 |
| attempt | `outcome` | yes | lines 203-210 |
| attempt | `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots` | yes | lines 211-228 |
| attempt | `seed` | lookup key only | line 176 |
| top level | `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `seeds` | **no** | - |
| `mechanicScenarios` | `finalHash`, `ledgerBalanced`, `targetValueFlowCents`, `outcome`, `core` | yes | lines 289-330 |
| `mechanicScenarios` | `seed`, `openingNavCents`, `terminalNavCents`, `profitCents`, `targetAccount`, `toolCodes` | **no** | - |
| `mechanicBands` | `basis`, `minTerminalNavRatio`, `maxTerminalNavRatio` per known scenario | equality only | lines 262-287 |
| `lensCounterfactuals` | `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, `pass` | yes | `assertLensCounterfactualDelta`, `scenario-library.ts` lines 989-1023 |
| `lensCounterfactuals` | `proxy` | **no** | - |

Full mode also requires the committed profit line in two prose files (lines 232-257).

## What works

- The suspected "boolean-only" seam is **not** present in the attempt path: NAV, profit and lot
  counts are compared numerically, not just the `profitable` boolean (lines 211-228).
- Lens drift compares the priced delta and both terminal hashes and refuses a non-positive delta
  (`assertLensCounterfactualDelta` lines 1019-1021).
- Mechanic scenarios compare the state hash, ledger balance, target value flow, outcome and core
  designation, and require a positive target value flow on core scenarios (lines 320-328).
- Any problem exits `1` with a named list and a regenerate instruction (lines 374-381).

## What is broken or missing

### The full check is guaranteed red on the README prose assertion

`proseSources` (lines 240-247) requires `README.md` to contain
`seeds 1–3: −23,045,970 / −27,508,202 / −16,597,981 cents`. The root `README.md` contains no such
line (grep-verified; it has no profit figures at all), while `lat.md/validity-evidence.md` does
contain the matching `... cents profit` phrase. Full mode therefore always pushes
`README.md profit figures drift from the committed artifact` and exits 1, regardless of the
simulation. `bun run check` and the release `reference-check` step both run full mode
(`package.json` line 15; `scripts/release.ts` line 184).

### Mechanic-scenario numbers are recorded but never checked

`runSalesMechanicScenario` returns `openingNavCents`, `terminalNavCents`, `profitCents`,
`targetAccount` and `toolCodes`, and the generator writes them
(`scripts/reference-year.ts` lines 32-45). The checker discards all but five fields
(lines 305-319). A scoring or settlement change that moves a scenario's profit while leaving its
terminal state hash identical would not be caught. `mechanicBands` is generated and equality-checked
but never evaluated against any `terminalNavCents / openingNavCents` ratio - the band is decorative.

### The 1-cent floor is applied to recomputed values, where it is a tautology

`PUBLISHED_PROFITABILITY_FLOOR_CENTS` (line 26) is checked against `attempt` from
`computeReferenceAttempts` (lines 161-175), where `attempt.profitable` comes from
`src/farmbench/engine/scoring.ts#scoreFarmRun`'s `profitable: profitCents > 0` (line 1354). For
integer cents, `profitable && profit < 1` and `!profitable && profit >= 1` are impossible. The
branch can never fire on recomputed data; the recorded artifact's flag is policed only by the
plain drift equality at lines 195-202. The doc statement that a "published" flag at or above the
floor failing as unprofitable (`validity-evidence.md#Baselines`) is not implemented; the unit test
that does check the recorded flag is `tests/unit/consequence-economics-calibration.test.ts` lines
95-102.

### `--explain` is incomplete

`differences` only records top-level `years` and attempt fields (`recordDifference`, lines
127-139 and 186-228). Lens drift (lines 343-357) and scenario drift (lines 289-330) add to
`problems` but never to `differences`, so `--explain` can print an empty diff with
`problemCount > 0`.

## Findings opened in this stage

- `RYH-02` - full check always fails on the missing README profit line (High).
- `RYH-06` - mechanic numeric fields unchecked; bands never applied (Medium).
- `RYH-07` - floor checks are unreachable on recomputed values (Medium).
- `RYH-11` - `--explain` omits lens/scenario differences (Low).
- `RYH-10` - partial-mode years comparison is self-referential (Low).

## Fix sketch

Restore the published profit line in `README.md` (or drop it from `proseSources` and keep the
`validity-evidence.md` assertion). Compare every recorded mechanic field (or drop them from the
artifact). Apply `mechanicBands` to `terminalNavCents / openingNavCents` and fail outside the band.
Move the floor check to the recorded attempts, or delete it as documentation of a guarantee that
drift equality already provides. Record lens/scenario differences in `differences`.
