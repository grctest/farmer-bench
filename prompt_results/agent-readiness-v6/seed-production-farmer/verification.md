# Verification - seed-production farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG.
- Prompt-cited symbols resolved: `isApprovedSeedSku`, `seedSkuGateMet`, `IP_ISOLATION_REQUIRED_M`, `REFUGE_REQUIRED_PCT`, `SAVED_TRAIT_SEED_FINE_CENTS`, `plantingBlocked`, `relicense_seed`, `REPLANT_SEED_UNITS`, `postStewardshipFine` - all present in current source (owners noted in F99-05).
- Fixed context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no tests, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used); runtime-probed (none); historical (prompt leads).

## Sources read

- `lat.md/specialty` material via `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/enterprise-economics.md`, `lat.md/flowers.md`, root `README.md`.
- Source: `specialty-contracts.ts`, `input-market.ts`, `inputs.ts` registry, `registry-work-order-planting.ts`, `registry-work-order-activation.ts`, `seed-populations.ts`, `foundation-seams.ts`, `emergency-response.ts`, `crop-completion-harvest.ts`.

## Limits and notes

- `lat.md/plan-prompts.md` and the map docs named by the prompt (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`) are absent from the current `lat.md/` tree; the audit contract was taken from the prompt itself and the remaining docs. Recorded as an index gap.
- SP-01 and SP-03 reproduce; no prior finding is resolved (matching the prompt's own note).
- The seed-production output chain is absent (F99-01), which is why the overall verdict is Not functional even though the stewardship gates on purchased seed are live.
- No EIO environment failures occurred.
