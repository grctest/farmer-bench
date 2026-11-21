# Stage 3 — Stocking

**Question:** Can the agent buy and stock fingerlings, are there quantity/water/power/season gates, and is the enabling tool discoverable?

**Answer (v2):** The purchase and stocking mutate real state and settle cash, but there are still no biological or site gates, no quantity cap, and the `pondId` needed to call the tool is still not published by the build step or any discovery surface. No fish feed/water/health tool was added by any remediation pass.

## Intended behavior (cite lat.md)

`lat.md/livestock-systems.md#Routine procedures` lists `[[src/farmbench/engine/animal-enterprises.ts#stockFishPond]]` as the second step of the bounded aquaculture cycle. `lat.md/enterprise-economics.md#Ancillary income` and `lat.md/land-water.md` show the pattern of paid, gated operations with published limits and notices; the prompt asks specifically whether water/power/season gates and quantity caps exist here. `lat.md/tool-domains.md#Schema fallbacks` governs whether the handler arguments (`pondId`, `fingerlings`) are expressible by a native tool caller.

## What works now (current source)

`[[src/farmbench/engine/animal-enterprises.ts#stockFishPond]]` (`src/farmbench/engine/animal-enterprises.ts:207-257`) is a real mutation:

- looks up the pond in `extendedSystems.aquaculture.ponds`, returning `UNKNOWN_ID` if absent (`:214-217`);
- rejects `ALREADY_STOCKED` if `pond.fingerlings` is already set (`:218-220`);
- validates `fingerlings` as a positive safe integer (`INVALID_QUANTITY`, `:221-223`);
- computes `costCents = fingerlings × (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)` = 300¢ per fingerling (200¢ stock + 100¢ feed, `:224-225`);
- rejects `INSUFFICIENT_FUNDS` when cash is short (`:226-228`);
- posts a balanced ledger entry (`livestock` debit / `cash` credit), recomputes cash, and writes `fingerlings`, `stockedYearIndex`, `stockedDay` onto the pond seam (`:229-255`).

The tool wrapper `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` (order 150, `src/farmbench/tools/registry/crop-animal-expansion.ts:355-380`) exposes `stock_fish_pond` with `{pondId, fingerlings}` and returns the engine code on failure. Its fallback schema has exactly `['action','fingerlings','pondId']` (verified in `src/farmbench/tools/input-schema-fallbacks.json`).

Invariants validate the stocked fingerling count (`src/farmbench/engine/state/invariants-extra.ts:167-177`).

Probe (`seed: '1'`, 100 fingerlings into `POND-0-1`): returned `OK`; cash 10,000,000¢ → 9,570,000¢ (−30,000¢ after build); pond seam gained `fingerlings:100, stockedYearIndex:0, stockedDay:1`. A second stock attempt returned `ALREADY_STOCKED`; an unknown id returned `UNKNOWN_ID`.

## What is broken or missing now (current source)

1. **The enabling input is still not discoverable.** `stock_fish_pond` requires `pondId`, but the build tool returns only `{acres:1}` (Stage 1/F2) and observation has no pond view. The agent must guess `POND-0-1`. There is still no `get_fish_pond_status` tool. Probe: the only way the probe obtained the id was by reading raw state / relying on the private `POND-${yearIndex}-${n}` format in `src/farmbench/engine/animal-enterprises.ts:166`. This is the single biggest reachability gap: the tool is callable but its required argument cannot be obtained from any advertised surface.

2. **No quantity caps.** There is no upper bound on `fingerlings` in `stockFishPond` or its tool schema (`src/farmbench/engine/animal-enterprises.ts:207-257`). The file defines `MAX_FISH_PONDS = 20` (`:26`) but nothing analogous for stocking density. A cash-rich agent can stock an arbitrary integer; the only brake is `Number.isSafeInteger` and available cash. The design question "quantity caps" has a negative answer.

3. **No water, power, season, or feed-reserve gates.** Stocking does not read `state.water`, `state.power`, weather, or the calendar beyond recording the current day. It cannot reject a winter stock, a drought/low-water site, an unpowered site, or a pond without feed inventory — the 100¢/fingerling "feed" is a bundled cash cost with no inventory or logistics. A source-wide search finds no fish water-quality, feed, or health tool. There is no notice if conditions are unsuitable.

4. **No per-acre relationship.** `acres` and `fingerlings` are independent. A 0.01-acre pond can hold an arbitrary integer of fingerlings; nothing computes a stocking density or scales mortality/yield by pond size. Yield at harvest is purely `fingerlings × 1.5 lb` (`src/farmbench/engine/animal-enterprises.ts:282`).

5. **Unit economics are still negative before any risk is applied.** 300¢/fingerling cost vs 1.5 lb × 180¢/lb = 270¢/fingerling revenue (Stage 6). Stocking *more* fish strictly *increases* the loss. An agent optimizing the lever it can control is led directly deeper into a dead end.

6. **No rejection guidance.** `INSUFFICIENT_FUNDS` names no credit tool; `ALREADY_STOCKED` names no harvest tool or next step (`:218-228`, `src/farmbench/tools/registry/crop-animal-expansion.ts:371-377`).

## Exact fixes

- Return `pondId` from `build_fish_pond` and add a `get_fish_pond_status` read tool that lists pond ids, stocking state, and readiness (Stage 1).
- Add a `MAX_FINGERLINGS_PER_ACRE` constant and validate `fingerlings <= acres × cap` inside `stockFishPond`, with an `OVERSTOCKED` code and a published profile.
- Gate stocking on season/day window and water/power availability (reuse the `[[src/farmbench/engine/water-rights.ts]]` and power-availability patterns from `lat.md/land-water.md`), returning explicit rejection codes and notices.
- Make feed a real inventory draw or publish a feed-reserve requirement rather than a flat bundled cost; add fish health/water-quality tools if the "keep the pond viable" persona is intended.
- Rebalance the economics so stocking is a genuine profit lever (Stage 6/7, F1).
- Add `enablingTool` hints on `INSUFFICIENT_FUNDS` and `ALREADY_STOCKED`.

**Severity:** High (the negative per-fingerling margin and unreachable `pondId`); Medium (missing caps/gates). See [findings-and-fixes.md](findings-and-fixes.md) F1, F2, F4.
