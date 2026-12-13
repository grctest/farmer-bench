# Verification - prevented-planting-indemnity-farmer

## Fixed evidence setup

- Seed: `1` (fixed seed of record). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- APH average and backfill: `src/farmbench/engine/insurance-engine.ts:436-504`.
- Enrollment APH/subsidy handling: `src/farmbench/tools/registry/insurance.ts:308-374`.
- Premium formulas: `src/farmbench/engine/insurance.ts:9-41`;
  `insurance-engine.ts:352-361, :507-518`.
- Claim identity, dedupe and acreage pools: `insurance-engine.ts:547-645`;
  `insurance.ts:842-892`.
- Prevented-planting settlement: `insurance-engine.ts:681-827`; Night caller
  `src/farmbench/engine/finance/lending-night.ts:116`.
- Farm-wide planted/harvested gate: `insurance-engine.ts:655-678`.
- Status readout: `src/farmbench/tools/registry/observe.ts:1188-1295`.
- Premium Night callers: `src/farmbench/engine/finance/insurance-night.ts:75`;
  `src/farmbench/engine/finance/obligations-night.ts:164`.

## What could not be verified

- Any cash delta or duplicate payout over a 365-day run: dispatcher probes are forbidden
  in this batch.
- Whether a claim is always refused when the crop is planted elsewhere: concluded from the
  farm-wide scan, not executed.
- Second-seed direction stability: the logic is seed-independent, but no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `insurancePremium(|aphYieldFromHistory(|settleDuePreventedPlanting(|preventedPlantingClaimKey(|insuranceSubsidyCents(`
  and `claim_prevented_planting`.
- `read` of `lat.md/enterprise-economics.md`, `lat.md/information-programs.md`,
  `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/events-markets.md`,
  `lat.md/finance.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 6 findings (F69-01 .. F69-06).
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Environment limitations

- The `lat` CLI/MCP is rooted at the session working directory and did not resolve
  FarmerBench sections; the FarmerBench `lat.md` files were read directly instead.
- No `lat check` was run (forbidden by the batch rules and out of scope for this read-only
  audit).
- No source, test, catalog, configuration or `lat.md` file was modified; all writes are
  confined to this directory.
