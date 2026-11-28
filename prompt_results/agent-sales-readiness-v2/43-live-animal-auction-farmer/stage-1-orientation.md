# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_auction_quote` at seed 1 returned `referenceCentsPerHead:111840`, three sealed bids (107366 / 111840 / 116314) and `fees: {commissionBps:200, yardageCentsPerHead:150}` with `enablingTool: cull_livestock`. The action=auction surface is reachable through `manage_livestock`, and `lat.md/events-markets.md` documents bid formation.

**Broken / missing (finding F-05, LOW).** The quote read shows the fee schedule but not the reserve fraction or reserve guidance. `lat.md/marketing-channels.md` describes reserve, yet the observation slice at `src/farmbench/engine/observe-views.ts:797-822` exposes no `livestockAuctionTerms`; the agent must know the hard-coded 0.85 fraction (`tools/livestock/registry-livestock-depth.ts:70`) from source.

**Fix.** Add a `livestockAuctionTerms` read with `reserveFraction`, `commissionBps`, `yardageCentsPerHead`, `shrinkPct` and `enablingTool: manage_livestock action:auction`.

Grounding: `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/livestock.md`.
