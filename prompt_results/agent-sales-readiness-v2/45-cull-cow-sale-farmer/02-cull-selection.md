# Stage 2 - Cull selection

Can the agent identify a cullable animal and read back the attributes the price
depends on?

## What works

- `cullClassForHerd` derives the class and months late from herd state
  (breeding status, days open, age, condition) - see
  `src/farmbench/engine/livestock-cohorts.ts` around `saleGateForHerd`'s
  neighbours and `registry-livestock.ts:2768-2780`.
- `sellLivestock` accepts `animalIds`; when supplied, head defaults to the id
  count (`registry-livestock.ts:2720-2735`), the ids must exist
  (`:2860-2875`), dead animals are rejected (`:2876-2890`), and per-animal
  weights feed `liveSaleListedPriceCentsPerHead` (`:2547-2585`).
- The caller can only self-report a *more* discounted class or a *later* date:
  an upgrade is rejected and echoed in `rejectedCullArgs`
  (`registry-livestock.ts:2758-2775`, `:3007-3015`).
- The sale response returns `cullClass`, `cullMultiplier`, `cullNote`,
  `priceCentsPerHead`, `welfareScore`, transport terms and removed head/value
  (`:2985-3035`).

## What is broken or missing

- **The price-relevant attributes are spread across tools.** Weight,
  condition, procedures, welfare and individual animal weights are in herd
  state/status and individuals; there is no single "cull candidate" read that
  returns all of them with the quote.
- **`cullClassForHerd` is not exposed as a read tool**; the observation slice is
  the only preview, and it is incomplete (see `01-orientation.md`).
- **The `cull_livestock` tool does not use the cull class at all** even though
  it computes it for an advisory
  (`src/farmbench/tools/registry/animal-care.ts:1105-1125`).
- **Head vs animalIds mismatch** is validated, but selecting animals with
  `animalIds` does not re-derive the herd-level cull class from those animals
  (class is herd-level; `registry-livestock.ts:2768-2775`).

## How to fix

1. Add a `get_cull_candidates` read returning herd, individual ids, weight,
   condition, cull class, months late, gate state and the settlement quote.
2. Derive the cull class from the selected animal ids when supplied.
3. Use the class in every cull outlet (see H1).
