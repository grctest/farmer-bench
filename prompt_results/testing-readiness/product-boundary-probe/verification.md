# Verification - product-boundary probe

## Verified

- Source read: `engine/perennial-blocks.ts` (`PERENNIAL_PROFILES`, horizon, `perennialBlockView`, `harvestBlock`), `engine/animal-enterprises.ts` (`FISH_CENTS_PER_LB`, `FISH_PROVISIONAL_PRICE`, `fishProvisionalPrice`), `engine/input-market.ts` (`refugeRequirementForSeedProduct`, `persistedRefugeAcres`, `refugeOrderGate`, order identity write), `tools/registry/inputs.ts`, `catalog/source-register.ts`, `tools/tool-codes.ts`, `tools/registry/crop-animal-expansion.ts`.
- Runtime: `bun src/farmbench/cli.ts play --seed 1 --max-tool-names 3 --commands ...` with `get_perennial_profiles`, `get_perennial_status`, `get_fish_pond_status`, `stock_fish_pond`, `sell_fish`, `order_input`. Output saved to `/tmp/opencode/probe52.out`.
- Docs read: `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/tools.md`, `lat.md/design-decisions.md` (Evidence over claims), `lat.md/validity.md`, `lat.md/scoring.md`, root `README.md`.

## Not verified

- Refuge attestation was **not runtime-probed**: the gate needs a signed specialty contract with refuge documents, which is a multi-step state setup. The branch is directly readable in source (`useAttestation = !persistedIdentity`).
- The fish fallback branch was **not runtime-probed** (the catalog row is present, so the normal path wins). The fallback is source-verified.
- No full simulated year was run; all probes were single-phase play calls.
