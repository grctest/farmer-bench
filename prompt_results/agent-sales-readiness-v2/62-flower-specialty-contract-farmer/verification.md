# Verification - 62 flower-specialty-contract-farmer

## Fixed evidence setup

- Seed: 42 (prompt suggests `--seed 1`; no run was made).
- Ruleset: current working tree.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime statements are "not re-probed".

## What was verified (source-verified)

- Florist terms row, unit, slots, premium and shortfall: `src/farmbench/engine/specialty-contracts.ts:1010-1037`.
- Terms/sign/file/sample/settle tools: `src/farmbench/tools/registry/markets-specialty.ts:765`, `:372`, `:560`, `:625`, `:811`.
- Slot validation at signing and persistence: `markets-specialty.ts:414-517`.
- Delivery booking creation and cleanup prefix: `markets-specialty.ts:518`, `:1845`.
- Miss detector quantity filter: `src/farmbench/engine/market-system.ts:896`.
- Identity derivation and weak variety gate: `markets-specialty.ts:258`, `:312`, `:327`; `specialty-contracts.ts:1131`, `:1212`.
- Shortfall pricing and payable subtraction: `markets-specialty.ts:1390-1405`; `specialty-contracts.ts:1106`.
- Caller marks ignored: `markets-specialty.ts:1325`, `:1358`.
- Tool registration: `src/farmbench/tools/registry.ts:167`.
- Cash/inventory posting: `markets-specialty.ts:1596`, `:1782`.

## What could not be verified

- Any ledger delta or standing change over a 365-day run: the dispatcher probe is not authorized and the harness was not run.
- Whether a late delivery actually pays the full premium at runtime: concluded from the absence of any date check in the settlement code, not executed.
- Whether the leaked `SPEC-DELIVERY-` item causes an invariant failure at year boundary: the scheduled list accepts it, but no run was made.

## Commands/queries used

No shell was available. Directory-scoped `grep` (include `*.ts`, path `src/farmbench`) plus direct `read` of the files above. Some grep calls returned no match for strings that were later read in the file, so every load-bearing symbol was confirmed by `read`.

## Evidence-class summary

- source-verified: 5 findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## AGENTS.md checklist

`lat.md`, source and tests were not modified (audit brief), and `lat check` could not run (lat CLI not installed, no shell). All output is confined to this directory.
