# Stage 4 — Milk grade

`milkGrade` is documented as a real quality gate. In current source it is a label computed from the same component economics that already price the milk; it changes neither the payable multiplier nor acceptance independently.

## What works

- `milkGrade` (`dairy-operations.ts:305-327`) derives `premium`/`standard`/`utility` from `milkComponentPricing().netMultiplier` plus fat/protein/SCC reasons, and returns a `multiplier` equal to that net multiplier (`:325`). It is called at `registry-livestock-sales.ts:697-702` and `registry-livestock.ts:888-891`, and the label is published in sale/collect result data (`:943`, `:888`). [[lat.md/livestock#Dairy and processing]]
- The graded label is consistent with cash: a "utility" grade corresponds to a low component/SCC multiplier, so it is not *misleading*, just non-causal.

## What is broken or missing for an AI agent

- The sale path pays `milkPricing.netMultiplier` directly (`registry-livestock-sales.ts:715-719`); `milkGrade(...).grade` and its `multiplier` field are never fed back into `baseRevenueCents` or an acceptance gate (F-02). An agent cannot earn a grade premium distinct from components/SCC.
- `milkGrade` recomputes `milkComponentPricing` a second time (`:310`) after the sale handler already computed it (`:691`), so v1's "conflicting tier tables" risk is avoided but there is redundant computation.
- No pre-sale grade projection is published (stage 1), so the label is known only after the sale result.

## How to fix

Make grade a settlement input: pass `milkGrade().multiplier` (or an explicit grade premium table) into `milkSettlementValueCents`, or document the grade as a display-only label and remove the pricing claim from [[lat.md/livestock#Dairy and processing]].

## Evidence

- `src/farmbench/engine/dairy-operations.ts:305-327`; `tools/livestock/registry-livestock-sales.ts:691-719,937-944`; `tools/livestock/registry-livestock.ts:888-891`.
- Live callers of `milkGrade`: `registry-livestock-sales.ts:697`, `registry-livestock.ts:888` — neither uses the returned `multiplier` for cash.
- Probe unavailable (F-08). [[lat.md/livestock#Dairy and processing]]
