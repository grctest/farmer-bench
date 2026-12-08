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

## Enhancement pass

Re-verified against the current tree (read/grep/glob only; no dispatcher probe, no model provider, no lat CLI):

- `F62-1` slot/due-day inert and booking leak: `markets-specialty.ts:498`, `:504-505`, `:518-535`, `:1390-1393`, `:1845`; `market-system.ts:896`.
- `F62-2` weak variety gate: `markets-specialty.ts:310-312`, `:327`; `specialty-contracts.ts:1131-1139`, `:1212`.
- `F62-3` optional committed quantity: `markets-specialty.ts:513-515`, `:1390-1397`; `specialty-contracts.ts:1106-1123`.
- `F62-4` florist programme exists: `specialty-contracts.ts:1010-1038`.
- `F62-5` private `deriveIdentityRecord`: `markets-specialty.ts:258`, caller `:1149`.
- New `NEW-01`: premium eligibility without a contract: `markets-specialty.ts:674-680`, `:1008-1043`, `:1076-1082`, `:1154-1158`, `:1234`, `:1352-1357`, `:1373-1377`.
- New `NEW-02`: `markets-specialty.ts:1123-1144` vs `flower-quality.ts:240-255`.

What could not be re-verified: any ledger delta, standing change or runtime code for a late/florist delivery - a dispatcher probe is not authorized. NEW-01 is derived from the control flow (identity-only settlement path) and the gate table, not executed.

Queries used: `grep` in `src/farmbench` for `deliveryDay|deliverySlot|SPEC-DELIV|varietyMet|passedSpec|shortfallPenaltyCents|ALREADY_SETTLED`, plus direct `read` of the line ranges above.

Evidence-class summary: source-verified 5 findings + 2 new; committed-artifact 0; runtime-probed 0; historical 0.
