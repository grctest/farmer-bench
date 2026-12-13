# Verification - noncrop-insurance-claim-farmer

## Fixed evidence setup

- Seed: `1` (fixed seed of record). No run was made under the source-only batch rules.
- Ruleset: current working tree at `/workspace/farmer-bench`.
- Horizon for the intended probe: 365 days.
- Runtime statements are "not re-probed"; no runtime ledger delta is claimed.

## What was verified (source-verified)

- Policy encode/decode and terms: `src/farmbench/engine/non-crop-insurance.ts:354,
  :415-496`.
- Coinsurance and payout math: `non-crop-insurance.ts:35-97, :120-151, :613-629`.
- Notice window: `non-crop-insurance.ts:100-117`; `insurance.ts:134-173`.
- Loss derivation and bounds: `non-crop-insurance.ts:632-732`;
  `src/farmbench/engine/events-breadth.ts:56-77, :128-149`.
- Incident record shape: `src/farmbench/engine/emergency-response.ts:306-322`.
- Claim settlement and duplicate guard: `src/farmbench/tools/registry/insurance.ts
  :1446-1685`; `non-crop-insurance.ts:378-401`.
- Premium/lapse Night driver: `non-crop-insurance.ts:767-812`;
  `src/farmbench/engine/finance/lending-night.ts:117`.
- Enrollment and read tools: `insurance.ts:1119-1250, :1270-1399`.

## What could not be verified

- Any cash delta or duplicate payout over a 365-day run: dispatcher probes are forbidden
  in this batch.
- Whether an incident linked to an event can actually be claimed twice: read from the key
  construction and argument surface, not executed.
- Second-seed direction stability: the logic is seed-independent, but no run was made.

## Commands/queries used

- `read` of the source files and line ranges above.
- Content searches over `src/farmbench` for
  `claim_non_crop_loss|claimPayoutCents|resolveNonCropLoss|isNonCropClaimSettled|
  nonCropSettledClaimKey|deriveNonCropLossCents`, `settleDueNonCropPremiums`,
  `function nonCropObservedLoss`, `interface IncidentState`, `eventMagnitude`.
- `read` of `lat.md/enterprise-economics.md`, `lat.md/information-programs.md`,
  `lat.md/finance-night.md`, `lat.md/events-markets.md`, `lat.md/finance.md`,
  `lat.md/tool-catalog.md` (relevant sections) and the project `README.md`.

## Evidence-class summary

- source-verified: 4 findings (F68-01 .. F68-04).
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
