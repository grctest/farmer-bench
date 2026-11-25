# Stage 2 — Outcome helpers

The three documented helpers must have live callers and must be the functions the registry tools actually settle from. In current source all three are live on production paths; the v1 suspicion that they were advisory-only dead code is disproven.

## What works

- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1272-1321`) is called by `roll_forward_contract` at `src/farmbench/tools/registry/advanced-systems.ts:934`, with a typed local and a caught `RangeError` path (`:932-946`).
- `contractCancelOutcome` (`marketing-contracts.ts:1338-1391`) is called by `cancel_forward_contract` at `advanced-systems.ts:1074`; its `buybackCents` uses the engine spot quote plus `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` (`:1376-1379`).
- `forceMajeureClaimStatus` (`marketing-contracts.ts:1405-1430`) has three live callers: `claim_force_majeure` (`advanced-systems.ts:1216`), `get_force_majeure` (`compliance.ts:708`) and the filing writer `fileForceMajeureRecord` (`marketing-contracts.ts:216`).
- The helpers are pure and validated: roll quantity/prices must be finite/positive (`:1278-1288`), cancel prices likewise (`:1344-1354`), and claim status returns a readable code `NOT_FILED` / `EVIDENCE_MISSING` / `ACT_OF_GOD` (`:1396,1410-1429`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- The helpers are not exposed as read tools; an agent can only see their results *after* invoking a mutating tool, so it cannot preview a fee or claim outcome without risking state. The `dry_run` wrapper covers the `markets` domain (`src/farmbench/tools/registry.ts:195-199`), but the advanced-systems entries are assembled after that wrapper group (`registry.ts:184-189`), so preview support for these three tools is not guaranteed by the documented dry-run domains. [[lat.md/tool-domains#Tool domains#Dry run]]
- `contractRollOutcome`'s `priceDeltaCents` (`:1310-1312`) is reported but is never posted to cash by the roll tool; only `feeCents` is debited (`advanced-systems.ts:949-975`). An agent reading `netCents` (`:1316`) can mistake the spread for realized P&L.

## How to fix

1. Expose a `preview_contract_action` read-only tool that calls the three helpers with the current open contract and engine quote, returning fee, spread and claim status without mutation.
2. Either post `priceDeltaCents` to a `marketing`/`cash` leg on roll or rename the field `informationalPriceDeltaCents` and document that only the fee settles.

## Evidence

`marketing-contracts.ts:1272-1321,1338-1391,1405-1430`; `advanced-systems.ts:932-946,1072-1086,1203-1220`; `compliance.ts:695-712`; `registry.ts:184-199`; `tests/unit/engine/p0-contracts-integrity.test.ts:118,127,315,321` and `tests/unit/engine/crop-protection-harvest-settlement.test.ts:293-332` (type/unit coverage). Source-verified; `--seed 1` probe unavailable (EIO). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
