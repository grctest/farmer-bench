# Stage 2 - Domain derivation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/active-domains.ts#activeDomains` (active-domains.ts:11-35)
  is a pure derivation: `farm` always; `livestock` from `state.livestock.length`;
  `apiary`/`bees` from `state.apiary.length`; `machinery` from the machine list;
  `storage` from structures; `manure` from a filed MMP (`initialFiledAt`);
  `aquaculture` from pond count.
- There is no activation flag or config switch anywhere in the function, which is
  exactly the documented contract in `lat.md/state-model.md#Active domains`.
- `hasDomain` delegates to the same function (active-domains.ts:6-8), and
  `activeEnterpriseDomains` is an alias, not a second definition
  (active-domains.ts:38).

## What is broken or missing

- The set is recomputed on every call and never persisted, so there is no audit
  trail of *when* a domain became active. The observation only shows the current
  set; replay would have to diff snapshots to reconstruct activation.
- `bees` is pushed together with `apiary`, so the two can never diverge even if a
  future change made hive work independent of colonies.

## Fix

- If activation history is wanted, emit a stable notice (for example
  `DOMAIN_ACTIVATED:<domain>`) from the purchase handlers behind a once-key,
  rather than persisting a second domain set that could disagree with state.
