# The id-uniqueness farmer — audit report

Audit of `prompts/extra-prompts/integrity/03-id-uniqueness-farmer.md` through the narrow lens: **uniqueness across the twelve typed id collections plus machine/operator ids holds after a sell/re-buy pivot that reuses array lengths.** Re-derived from the current tree on 2026-12-29 with fixed-seed (`seed 1`) dispatcher probes.

## Implementation verdict (2026-12-31)

**All eight findings (F1–F8) are implemented and verified.** `effects.emit` now derives notice ids from the stable event key and passes them through `uniqueNoticeId`; `nextMachineId` returns canonical `M-###` ids above a persisted `machineIdHighWater` and persisted notice references; hired worker ids use canonical `W-###`; a fully sold herd leaves the collection (unless it still owns a poultry cycle) and a re-buy mints a fresh id; lease expiry has one shared path that also removes orphaned `lease_payment` rows; `assertUniqueIds` checks disjoint entity namespaces across collections (allowing only the parcel/lease parity) and reports all duplicate collections in one error; the every-tick `assertSummaryInvariants` tier now enforces duplicate-id uniqueness; and run manifests persist an `idUniqueness` summary. Regression coverage lives in `tests/unit/engine/id-uniqueness-report.test.ts`, and the existing allocator/effects/every-tick tests were updated to the canonical/precise contract. Golden/reference artifacts that embed machine, worker or emitted-notice ids (`docs/reference/scripted-year-baseline.json` and any stored manifests) are stale and were intentionally not regenerated; see the implementation status in findings-and-fixes.md.

### Original audit verdict (2026-12-29)

**Qualified pass — the uniqueness gate is live and fail-fast, and the seed-1 sell/re-buy pivot produced no duplicate ids in the twelve collections; four defects remain in the allocator seam.**

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs `assertUniqueIds` over 20 collections (including `herd`, `machine`, `notice`, `work order`, `field`, `labour worker`, `bound machine`, `bound operator`) on every mutating tool commit (`dispatcher.ts:1660`), on the Night-close tick (`facade.ts:337` / `tick.ts:122`), on persisted reads (`snapshot-storage.ts:378`) and on archive verification.
- A seed-1 pivot (sell all `H-001` layer head, buy/lease/sell a machine, re-buy) stayed unique at every checked state and re-buy minted `M-2` (never `M-1`). `assertStateInvariants` rejects a duplicated id with `TypeError: state contains duplicate herd IDs`, surfaced to the agent as `VALIDATION_ERROR / INVARIANT_VIOLATION`.
- Defects: (1) `effects.ts` `emit` mints `NOTICE-<notices.length+1>` instead of using `uniqueNoticeId` — a notice gap causes a real duplicate and a fail-fast rejection; (2) `nextMachineId` has no persisted high-water, so after a lease return is cleaned it can re-mint an id still named in a `LEASE_EXPIRED` notice; (3) the livestock sell path never removes a herd row, so the "collection shrinks" pivot is unreachable and the herd high-water guard is never exercised by a same-species re-buy; (4) `nextMachineId` / worker ids are not zero-padded `PREFIX-###` even though `parseId` rejects them.
- Opening state already contains one cross-collection id overlap (`home_place_40` is both parcel and lease id); the hub checks per-collection, not cross-collection.

## Evidence classes

- `source-verified` — symbol/file citations read directly in the current tree.
- `runtime-probed` — fixed-seed (`seed 1`) probes run 2026-12-29; commands and outputs in [verification.md](verification.md).
- `committed-reference` — committed seed-1 full-year artifacts (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`). No live 365-day dispatcher rerun was performed (~10 s+ per simulated day).
- `lat.md` — design-intent citations.

## Report contents

- [verification.md](verification.md) — evidence classes, probe log, anchor/caller checks, limitations.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [01-orientation.md](01-orientation.md) — enumerate the id collections and the uniqueness promise for each.
- [02-baseline-snapshot.md](02-baseline-snapshot.md) — seed-1 opening id snapshot through the harness.
- [03-sell-pivot.md](03-sell-pivot.md) — sell livestock and machines; does the collection shrink and free ids?
- [04-re-buy-pivot.md](04-re-buy-pivot.md) — re-buy so lengths are reused and new ids are minted.
- [05-notice-path.md](05-notice-path.md) — notice ids after the pivot; `uniqueNoticeId` coverage.
- [06-cross-collection-check.md](06-cross-collection-check.md) — all collections + machine/operator ids compared for collisions.
- [07-per-tick-invariant.md](07-per-tick-invariant.md) — `assertStateInvariants` at each validated tick and duplicate-id rejection.
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence and whether recycled ids are recorded at settlement.

## Method

- Every prompt-named symbol was resolved to its file, export status and live production callers.
- Focus docs read directly: `lat.md/core-primitives.md#Identifiers`, `lat.md/invariants.md#Invariant hub`, `lat.md/state-seams.md#Catalog references`, plus `README.md`, `lat.md/state-model.md`/`simulation.md` sections and the tool-surface docs.
- Probes were run from `/tmp/id-uniqueness-probes/` so the report folder's `prior/` and `probes/` (not present) were left untouched; probe sources are reproduced in [verification.md](verification.md).
