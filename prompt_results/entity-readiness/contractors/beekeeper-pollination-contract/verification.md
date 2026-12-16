# Verification - `neighbour-apiary`, `manage_bees`

- Seed `farmbench-audit-beekeeper-pollination-contract-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Apiary neighbour exists: `neighbour-apiary` 'Willow Creek Apiary', kind beekeeper, sensitive_crop true (`src/farmbench/catalog/data/community/neighbours.json`) | Beekeeper counterparty: `COUNTERPARTY.beekeeper = 'beekeeper'` (`src/farmbench/engine/reputation.ts:33`) | Booking surface is manage_bees, not a hire tool: offers/accept/inspect actions in `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `pollinationOffers` is a private helper (`:59`, called `:236`, `:351`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
