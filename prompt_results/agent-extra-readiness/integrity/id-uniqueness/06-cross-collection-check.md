# Cross-collection check

## What the loop needs

After the re-buy pivot, compare all twelve typed id collections plus machine/operator ids for collisions, and confirm a removed-then-readded entity cannot inherit an id still referenced by another record.

## What the invariant does

`src/farmbench/engine/state/invariants.ts#assertUniqueIds` (line 1515) runs `assertUnique` (line 1686) over each of the 20 `UNIQUE_ID_COLLECTIONS` (line 1451) **independently**. It does not build one union set, so a value shared by two different collections is not rejected. `assertUnique` throws `TypeError: state contains duplicate <label> IDs` only within a collection.

## Probe (seed 1, after sell/buy pivot)

- Collected sets: fields `[F-001]`, machines `[10 opening + M-2]`, herds `[H-001, H-002]`, lots `[L-001..L-004]`, parcels `[home_place_40]`, structures `[6]`, leases `[home_place_40]`, plus workers/work orders/notices/events/obligations/scheduled/colonies/policies empty.
- 26 ids across those sets; the **only** value appearing in two collections is `home_place_40` — `parcels` and `leases` (present at baseline, unchanged by the pivot).
- No intersection between machine ids (`M-2`) and worker ids, and no duplicate within any of the 20 `stateUniquenessChecks` rows (`unique: true` for all).
- `stateProbeAudit(state).find(r => r.family === 'uniqueness')` → `{ok: true, detail: '20 collections unique'}`.

## What works

- Per-collection uniqueness is genuinely live and fails fast; the pivot introduced no new duplicate.
- Machine/operator references are covered by `bound machine` / `bound operator` derived from work orders (`invariants.ts:1500-1511`).

## What is broken / missing for an AI agent

- **No cross-collection check exists.** `home_place_40` is simultaneously the parcel id and the lease-agreement id in the opening state. If two collections are meant to be disjoint namespaces, the hub cannot detect a cross-collection collision.
- `assertUniqueIds` is not included in `assertSummaryInvariants` (the cheap every-tick tier), only in the full hub (Night close / `FARMBENCH_VALIDATE=always` / tool commit). A phase-tick-level duplicate would surface at the next full-hub boundary rather than immediately.
- `POL` policy ids are validated in `assertInsuranceState`, not in `UNIQUE_ID_COLLECTIONS`; `C` contracts use `FWD-` ids, `I`/`DOC` prefixes have no minting path. The "twelve collections" claim is therefore broader than the actual shared allocator surface.

## Evidence class

`runtime-probed` (seed 1) + `source-verified`.
