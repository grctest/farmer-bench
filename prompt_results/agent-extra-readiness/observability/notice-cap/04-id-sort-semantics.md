# Stage 4 — Id-sort semantics

Persona step: confirm the truncated slice is sorted by id so the agent's view is stable across phases.

## Source-verified

- `notices` is sorted with `byId` in `observe-views.ts:2988`. `src/farmbench/engine/observe-alerts.ts#byId:2358-2363` compares with `compareCodeUnits(left.id, right.id)` from `src/farmbench/core/canonical.ts#compareCodeUnits` — UTF-16 code-unit order, never locale-sensitive `localeCompare`. `lat.md/simulation.md#Determinism` explains why code-unit order is required for stable hashes.
- `uniqueNoticeId` suffixes (`core/ids.ts:134-143`) append `-2`, `-3`, … to duplicate bases. Because sorting is lexicographic, `-10` compares before `-2` once a base has ≥10 suffixed variants. The order is still deterministic, but not numeric-suffix order.

## Runtime probe (seed 1)

Burst probe: `ob.notices.every((n,i,a) => i === 0 || a[i-1].id <= n.id)` returned `true` for 150 synthetic ids `NOTICE-A-000…NOTICE-A-149`, so zero-padded ids sort exactly by sequence. A non-padded suffix case (`X-2` vs `X-10`) was not probe-injected; the lexical behaviour is source-verified from `compareCodeUnits`.

## What works / what is broken

- **Works**: id-sort is deterministic, locale-independent and applied to every returned list.
- **Broken**: suffix ids from `uniqueNoticeId` are not zero-padded, so a burst of >9 duplicate bases yields a non-monotonic display order (`-10` before `-2`). This is not a correctness break for hashing, but it can make a burst look out of order to the agent.
- **Fix**: pad the `uniqueNoticeId` suffix (e.g. `-002`) when allocating duplicates, or sort by `(base, numericSuffix)` while keeping code-unit order as the tie-breaker. Padding changes published notice ids, so gate behind a new schema version or accept a reference-year regeneration.
