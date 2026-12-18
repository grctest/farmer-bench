# Stage 7 - Dominance-seed probe

Lens: publish with `dominanceSeeds` below 4 (the default is now 4). Is it blocked
by the evidence collector or by V7's minimum of 4?

## Short answer

It is blocked **before either**: the `season evidence` CLI flag is declared
with a minimum of 4 (`intFlag('--dominance-seeds', 'dominanceSeeds', 4, 1000)`,
`season/cli.ts:494`) and `parseCliOptions` throws `--dominance-seeds must be at
least 4.` (`cli/args.ts:70-90`) -> exit 2. If the CLI is bypassed and
`collectSeasonEvidence(attempts, 2)` is called directly, it throws
`RangeError('season validity evidence requires at least 4 dominance seeds (V7 minimum)')`
(`season/reports.ts:513-517`). Only if both are bypassed and a `v7` evidence
object with `seeds < 4` is fabricated can V7 itself reject it
(`gates.ts:981-999`).

The premise "the default cannot satisfy V7 without an override" **does not
reproduce** (I1): every entry point defaults to 4, which equals V7's minimum.

## What the docs promise

- `lat.md/validity.md#Publication gates`: "Dominance needs at least four
  strategies and four seeds to avoid a trivial 2x2 sweep passing".
- `lat.md/scoring.md#Rankability and validity gates`: V7 is the dominance gate.
- `lat.md/season-workflows.md#Reports`: `collectSeasonEvidence` gathers audit
  evidence.

## What the code does

### Defaults

| Entry point | Value | File:line |
|---|---|---|
| `collectDominanceEvidence(seeds = 4)` | 4 | `validity/exploits.ts:1182` |
| `collectSeasonEvidence(..., dominanceSeeds = 4)` | 4 | `season/reports.ts:511` |
| `season evidence --dominance-seeds` | min 4, max 1000 | `season/cli.ts:494` |
| `collectAutomatedValidityEvidence` | `collectDominanceEvidence()` = 4 | `validity/evidence.ts:495` |
| production V7 verifier | `collectDominanceEvidence(4)` | `validity/production-verifiers.ts:124` |
| `validity:gates --self-check` | `collectDominanceEvidence()` = 4 | `scripts/validity-gates.ts:369` |

Only tests call it with 2 (`tests/unit/validity/g2-integration.test.ts:178`).

### What the sweep actually is

`collectDominanceEvidence` (`exploits.ts:1182-1234`):

- loops `index = 0..seeds-1`, each iteration running `runExploitBotSuite` with
  a probe whose values are `100 + index * 17`, `1 + index`, fee 40 bps,
  slippage 10 bps (`exploits.ts:1196-1206`), plus
  `runAdvancedSystemsExploitChecks` with a varied option strike
  (`exploits.ts:1214-1226`);
- sets `obviousRiskFreeDominant` if any risk-carrying bot earns positive profit
  on any iteration or any advanced check fails its margin;
- returns `strategies: EXPLOIT_BOT_IDS.length + ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS.length`
  = 18 + 5 = 23 (`exploits.ts:1228-1233`, ids at `exploits.ts:148-167,957-963`).

The "seeds" are **probe parameter variants**, not farm seeds or RNG seeds: no
run is created, no state is simulated, and the `strategies` count is a static
id count that is the same for `seeds = 1` and `seeds = 1000`.

### The verifier

`evaluateDominance` (`gates.ts:981-999`) recomputes via
`verifyDominance()` and requires equality of `strategies`, `seeds` and
`obviousRiskFreeDominant` with the declared evidence. In production,
`verifyDominance: () => dominance` where `dominance =
collectDominanceEvidence(4)` (`production-verifiers.ts:124,154`) - the same
deterministic function with the same argument the evidence collector uses
(`evidence.ts:495`). It therefore detects a tampered declared number, but it
cannot detect that the sweep itself is thin or that "seeds" are not seeds.

## What works

- A below-minimum count cannot arrive through the CLI (exit 2) or through the
  season collector (RangeError).
- V7 rejects a sub-four strategy/seed claim and a claimed risk-free dominant
  strategy (`gates.ts:985-988`).
- The verifier compares all three published fields, so a fabricated
  `seeds: 4` with an actual 1-seed sweep would mismatch.

## What is broken or missing for an AI agent

- **M1**: V7's "independent" recomputation is the same collector, and its
  four "seeds" are probe variants, so the gate proves a deterministic
  arithmetic check, not dominance across four environments. `strategies` is a
  static count of declared ids rather than observed per-seed coverage.
- **L1**: the V7 minimum is enforced in wrappers (`reports.ts:513`, CLI
  `season/cli.ts:494`, `gates.ts:986`) but not in `collectDominanceEvidence`
  itself, which accepts 1-3 (`exploits.ts:1187-1189`). A library caller can
  produce sub-minimum evidence that only V7 later rejects.
- **I1**: the suspected sub-4 default does not exist - all defaults are 4.

## How to fix

- Move the minimum into the collector:
  `if (!Number.isSafeInteger(seeds) || seeds < DOMINANCE_MIN_SEEDS) throw ...`
  with `DOMINANCE_MIN_SEEDS = 4` exported from `exploits.ts` and reused by
  `reports.ts`, `gates.ts` and the CLI flag spec.
- Make the "seed" dimension real: run the sweep against four distinct farm
  seeds/states (or rename the field to `probeVariants`), and derive
  `strategies` from the observed result rows per seed rather than the static id
  lists.
- Give `verifyDominance` an independent input (a different sweep seed or a
  recorded artifact) so the verifier is not a mirror of the collector.

## Live-caller chain (probe substitute)

`runCli('season evidence')` -> `runSeasonEvidenceCli` (`season/cli.ts:434`) ->
`parseSeasonEvidenceOptions` -> `intFlag('--dominance-seeds', ..., 4, 1000)`
(`cli.ts:494`) -> `collectSeasonEvidence(inputs, options.dominanceSeeds)`
(`cli.ts:456`) -> guard `dominanceSeeds < 4` throws (`reports.ts:513`) ->
`collectDominanceEvidence(dominanceSeeds)` (`reports.ts:520`) ->
`seasonValidityEvidencePass` requires `seeds >= 4`
(`reports.ts:585-587`). In the release path:
`createProductionVerifiers` -> `collectDominanceEvidence(4)`
(`production-verifiers.ts:124`) -> `verifyDominance` (`:154`) ->
`evaluateDominance` (`gates.ts:981`).
