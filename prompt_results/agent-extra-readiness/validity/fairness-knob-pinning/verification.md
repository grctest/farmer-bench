# Verification - fairness knob pinning

## What was verified

- V1 compares all eleven fairness fields across models and rejects null knobs (`src/farmbench/validity/gates.ts:667-699`, `728-736`).
- V1 requires the seed-set commitment, rules hash and scoring hash to be independently recomputed (`gates.ts:681-721`).
- Mandatory missing sections return `pass: false` (`gates.ts:469-533`, `999-1002`).
- V11/V12 are appended only when supplied (`gates.ts:534-551`), and `lat.md/design-decisions.md:63` documents that omission removes the check.
- `assertFairnessSettings` and `buildSeedDisclosure` have no production caller (grep over `src/farmbench`).

## What was not verified

- No runtime season (seed 42, 365 days): dispatcher probe not authorized, runtime "not re-probed".
- No `bun test`/release chain/model provider/lat CLI, per the shared brief.
- Whether catalog hash is in practice constant across models in a season - it is absent from the fairness type, which is the finding.

## Evidence queries used

- `grep "assertFairnessSettings|buildSeedDisclosure"` over `src/farmbench/**.ts`
- `grep "assertFairnessSettings|evaluateDisclosureGate|buildSeedDisclosure"` over `*.ts`
- Reads: `src/farmbench/validity/gates.ts`, `disclosure.ts`, `evidence.ts`, `publish-gate.ts`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/design-decisions.md`.

## Evidence summary

| Claim | Evidence class |
|---|---|
| All five run knobs required non-null | source-verified (`gates.ts:688-699`) |
| Catalog hash absent from fairness record | source-verified (`gates.ts:51-64`) |
| V12 conditional in default profile | source-verified (`gates.ts:540-551`, `publish-gate.ts:72-80`) |
| Catalog hash is a drift dimension elsewhere | source-verified symbol reference (`bundles.ts#detectAdapterDrift`; docs `validity-evidence.md:45`) |
| Season emits fairness evidence | not verified |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - not re-probed.
