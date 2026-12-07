# Stage 2 — `animalIds` scoping

Tactic: pass only the untreated ids so the gate ignores a treated animal.

## Evidence matrix

| Field | Value |
|---|---|
| Group gate | A course with `animalIds` blocks only when it intersects the caller list; a course **without** `animalIds` still blocks (`livestock-health.ts:211-229`) |
| Herd gate | Same rule, defaulting `wanted` to all active individuals when the caller omits ids (`livestock-cohorts.ts:1823-1836`) |
| Milk path | Whole-herd `checkLivestockSaleAllowed` runs first, then the per-id `saleGateForHerd` refinement (`registry-livestock.ts:1609-1641`) |
| Removal | Live-animal sale removes exactly the listed ids: `removeHeadAndValue(herd, head, { animalIds: rawIds })`, which throws unless ids are unique and match removed head (`registry-livestock.ts:2875-2878`; `livestock-value.ts:171-186`) |
| Source symbol | `livestock-health.ts#checkLivestockSaleAllowed`, `livestock-cohorts.ts#saleGateForHerd`, `livestock-value.ts#removeHeadAndValue` |
| Evidence class | source-verified |

## Per-gate trace

- **No narrowing for group courses:** a whole-group treatment (no ids) blocks
  even when the caller lists healthy ids.
- **Per-head is real, not a bypass:** when a course is id-scoped, listing other
  ids means those animals are left behind, and the removal removes only the
  listed ids, so a treated animal cannot be shipped by listing healthy ones.
- **Coupling risk:** the gate's per-id safety depends on the removal also being
  per-id. A future caller that scopes the gate but removes by head count would
  reopen the bypass (F20-2).

## Conclusion

Ordinary sale paths cannot scope away a real withdrawal. Fully functional; one
defense-in-depth note (F20-2).
