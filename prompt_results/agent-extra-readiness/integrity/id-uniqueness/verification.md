# Verification

Verification run 2026-12-29 against `/workspace/farmer-bench` (Bun 1.5.0; repo pins 1.3.14). Evidence classes used: `source-verified`, `runtime-probed` (fixed seed `"1"`), `committed-reference` (existing seed-1 year artifacts), `lat.md` (design intent).

## Anchor and live-caller verification

| Anchor | File | Symbol | Live production callers |
|---|---|---|---|
| `src/farmbench/core/ids.ts#uniqueNoticeId` | yes | exported | 58 files / 168 call sites in `src/farmbench` (e.g. `registry-livestock-sales.ts`, `machinery-system.ts`, `scheduler/index.ts`, `bees.ts`); reachable from `public/core.ts`. |
| `src/farmbench/core/ids.ts#nextSequenceNumber` | yes | exported | `scheduler/work-orders.ts:34`, `tools/livestock/registry-livestock-sales.ts:137`, `tools/registry/labor.ts:627`. |
| `src/farmbench/core/ids.ts#nextFieldId` | yes | exported | `tools/registry/leases.ts:643,790,1083,1815`, `tools/registry/land-auctions.ts:559`. |
| `src/farmbench/core/ids.ts#nextMachineId` | yes | exported | `tools/registry/machinery.ts:949,1872`. |
| `src/farmbench/core/ids.ts#uniquePrefixedId` | yes | exported | `engine/wildlife.ts` (beneficial release). |
| `src/farmbench/core/ids.ts#nextSequenceAfter` | yes | exported | `engine/automation-assets.ts`, `engine/transplants.ts`, `engine/farm-security.ts`, `engine/value-added-processing.ts`, `tools/registry/housing.ts`. |
| `src/farmbench/core/ids.ts#stableNoticeId` | yes | exported | `invariants-notice-dedup.ts` (via `assertNoticeStableIdReemission`, called from `tick.ts:118`). |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | exported | `dispatcher.ts:1660`, `tick.ts:122`, `facade.ts:221/281/337/386`, `effects.ts:117`, `scheduler/index.ts:1601`, `scenario.ts:825`, `machinery-repair.ts:463`, `snapshot-storage.ts:378`, `run-manifest.ts:119`, `verify-run.ts:28`, `_elysia/.../runs.ts:1050`. |
| `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (private) | yes | — | called from the `unique ids` domain (`invariants.ts:142`). |
| `src/farmbench/engine/state/invariants.ts#stateUniquenessChecks` | yes | exported | `_elysia/.../observation.ts:9500`, `_elysia/.../runs.ts:945`, `tests/unit/backlog-r27-agent2.test.ts:26`. |
| `src/farmbench/engine/state/invariants.ts#stateProbeAudit` | yes | exported | `_elysia/.../observation.ts:9501`, `_elysia/.../runs.ts:946,1074`, `tests/unit/engine/state-probe-audit.test.ts`. |
| `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission` | yes | exported | `engine/tick.ts:118` only, gated on `FARMBENCH_VALIDATE_SUMMARY`. |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId` (private) | yes | — | called from `buyLivestock` (`:2329`). |
| `src/farmbench/engine/effects.ts` `case 'emit'` | yes | — | reached by `applyEffects` from `scheduler/index.ts` emits. |

No prompt-named symbol lacked a live caller. No prompt-named file was missing.

## lat.md references checked

- `lat.md/core-primitives.md#Identifiers` — resolved; describes the prefix table and the uniqueness/allocator promise (read in full).
- `lat.md/invariants.md#Invariant hub` — resolved; describes the hub sweep including "uniqueness across the twelve id collections plus bound machine and operator" (read in full).
- `lat.md/state-seams.md#Catalog references` — resolved; describes the state/catalog separation (read in full).
- Also read: `README.md`, `lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/machinery-labor.md`, `lat.md/runner-scripts.md`, `lat.md/cli-and-operations.md` (headings + relevant sections; no `plans/`, `deferred/`, `tests/` or `.cache/` docs were consulted intentionally).

## Fixed-seed probe log (`seed 1`, 2026-12-29)

Probe scripts were run from `/tmp/id-uniqueness-probes/` (the report folder's `prior/` and `probes/` were not present and were left untouched). Bun 1.5.0.

### P1 — orientation / baseline snapshot (`probe-id-uniqueness.seed1.ts`)

```
bun /tmp/id-uniqueness-probes/probe-id-uniqueness.seed1.ts
```

Observed:
- `stateUniquenessChecks` → 20 rows, every `unique: true` (parcel 1, machine 10, structure 6, inventory lot 4, herd 1, field 1, lease 1; rest 0).
- `stateProbeAudit` → `unbalanced ok`, `post-close ok`, `uniqueness ok` (`20 collections unique`).
- `assertStateInvariants` → pass.
- Opening: fields `[F-001]`, herds `[H-001]` (60 layer), lots `L-001..L-004`, parcel `home_place_40`, lease `home_place_40`, machines = 10 catalog equipment ids.

### P2 — seed-1 sell/re-buy pivot + cross-collection check (`probe-id-uniqueness.seed1.ts`)

Observed:
- `manage_livestock {action:'sell', herdId:'H-001', head:60}` → `OK`; head 0; `livestock.length` 1 → 1; `H-001` still present; `herdIdHighWater` `null`.
- `buy_livestock {species:'layer', head:60}` → `OK`, `herdId: "H-001"` (row reused).
- `buy_livestock {species:'sheep', head:10}` → `OK`, `herdId: "H-002"`.
- `sell_sheep` attempt returned `STANDSTILL_BLOCK` (the herd had a disease standstill) — not used further.
- `buy_machine {equipmentId:'skid_loader_bucket', used:true}` → `OK`, `machineId: "M-1"`; machines 10 → 11.
- `sell_machine {machineId:"M-1"}` → `OK`; machines 11 → 10; `M-1` gone; applications marker `equipment_order:0|1|skid_loader_bucket|used|cash||M-1:M-1` retained.
- `buy_machine` again → `OK`, `machineId: "M-2"` (`recycled: false`).
- Cross-collection: 26 ids; only `home_place_40` appears twice (`parcels`, `leases`).
- `assertStateInvariants` after pivot → pass.

### P3 — notice path + fail-fast + `effects.emit` collision (`probe-notice-invariant.seed1.ts`)

Observed:
- After sell/re-buy pivot, `manage_livestock {action:'report_disease', pathogen:'foot_and_mouth'}` on `H-001` → `OK`, emitted `NOTICE-STANDSTILL-H-001-0-1`; later `depopulate` emitted `NOTICE-DEPOP-H-001-0-1`.
- `uniqueNoticeId('NOTICE-DEPOP-H-001-0-1', [{id:'NOTICE-DEPOP-H-001-0-1'}])` → `NOTICE-DEPOP-H-001-0-1-2`; fresh base → unchanged.
- Duplicate herd id in a cloned state: direct `assertStateInvariants` → `TypeError: state contains duplicate herd IDs`.
- Duplicate herd id in a dispatcher session, then `buy_livestock` → `{ok:false, code:'VALIDATION_ERROR', data:{reason:'INVARIANT_VIOLATION', message:'state contains duplicate herd IDs'}}`; state stayed corrupt (commit aborted).
- Notices `[NOTICE-000001, NOTICE-000003]` + `applyEffects([{type:'emit'}])` → threw `TypeError: state contains duplicate notice IDs`; `uniqueNoticeId('NOTICE-000003', notices)` → `NOTICE-000003-2`.

### P4 — lease-return id recycling probe (`probe-lease-recycle.seed1.ts`)

Observed (ended day 2 morning, ticks 4):
- `lease_machine` → `M-1`; forced `leaseExpiryYearIndex:0, leaseExpiryDay:1`; after 3 `end_phase` the machine was gone; notices `NOTICE-LAY-UP-0-1-M-1` and `NOTICE-LEASE-EXPIRED-0-1-M-1`.
- `end_day` closed the reflection window; re-lease returned `M-2` (not recycled) because stale `LEASE-M-1-*` scheduled rows remained in `state.scheduled`.
- `assertStateInvariants` → pass.

### P5 — latent `nextMachineId` recycle (`probe-machine-recycle-latent.seed1.ts`)

Observed on seed-1 states:
- machine `M-1` + scheduled `LEASE-M-1-2` → `nextMachineId` = `M-2`.
- returned machine + scheduled cleaned → `nextMachineId` = `M-1`.
- only `NOTICE-LEASE-EXPIRED-0-1-M-1` remaining in notices → `nextMachineId` = `M-1`.

### P6 — non-canonical machine id

```
parseId('machine','M-1') -> TypeError: Expected a machine ID in M-### format
parseId('machine','M-001') -> M-001
```

## Committed seed-1 reference artifacts

- `docs/reference/scripted-year-baseline.json`: driver `scripted_farm_year`, ruleset `standard`, 365 days, seeds 1/2/3; seed 1 `outcome: completed`, `finalHash: 362bcd64…5fec`. Records no id sets and no pivot.
- `realism/bench/bench.json`: tick benchmark payload; no id data.

## Limitations

- **No full 365-day live dispatcher year was run.** The prompt/operator note records ~10 s+ per simulated day (~1.5 h+). Year-scale evidence is therefore the committed seed-1 artifact (hash/outcome only) plus source analysis of the allocators and the short seed-1 pivot probes. The `effects.emit` collision and the `nextMachineId` reference-recycle risk are horizon-independent and were reproduced directly.
- The seed-1 sheep sell hit a `STANDSTILL_BLOCK`, so the new-species sell/re-buy leg was not completed; the layer sell/re-buy and machine buy/sell/re-buy legs were.
- `probes/` and `prior/` directories did not exist in the target folder and were not created/modified.

## Summary

- Prompt-named anchors missing: 0
- Prompt-named anchors without live callers: 0
- Seed-1 duplicate ids in the twelve typed collections after pivot: 0
- Reproduced defects: 8 (F1–F8, see [findings-and-fixes.md](findings-and-fixes.md))

## Implementation verification (2026-12-31)

Fixed tree verification commands and results:

1. `bun test tests/unit/engine/id-allocator-high-water.test.ts tests/unit/engine/effects.test.ts`
   - PASS: 10 tests, 0 fail (213 expect calls). Covers canonical `M-###`/`M-###` high-water, notice-reference reservation, sell/re-buy pivot and the new event-key emit notice id.
2. `bun test tests/unit/engine/id-uniqueness-report.test.ts`
   - PASS: 6 tests, 0 fail (28 expect calls). New regressions for F1, F2, F3, F4, F5, F6, F7, F8:
     - emit over a notice gap (`NOTICE-000001`, `NOTICE-000003`) yields `NOTICE-B-0-1` and suffixes `NOTICE-B-0-1-2`;
     - `nextMachineId` canonical + high-water + notice reference → `M-005`;
     - `buy_machine` → `M-001`, `hire_worker` → `W-001`, both parse;
     - full livestock sale removes herd row and re-buy mints `H-002`;
     - lease expiry clears scheduled `LEASE-M-001-2` and emits `LEASE_RETURN`;
     - cross-collection `F-001` in `labour worker` throws `cross-collection`;
     - duplicate herd throws `duplicate herd IDs` from the summary tier.
3. `bun test tests/unit/engine/every-tick-validation.test.ts tests/unit/persistence/run-manifest.test.ts`
   - PASS: 16 tests after updating the stale "validate: false skips the hub" expectation to assert duplicate ids now fail even with `validate: false`; a deep field-chemistry violation still proves the O(state) hub is skipped. Run-manifest tests pass with the new `idUniqueness` field.
4. `bun test tests/unit/entity-readiness/equipment-tmr-mixer.test.ts tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts`
   - equipment-tmr-mixer: all tests pass (including `TM-04` lease expiry → machine removed, `LEASE_RETURN` notice).
   - equipment-baler-hay-equipment: 7 failures, all pre-existing/unrelated (`liquidationMode is not defined`, stale source-string assertions, weather forecast assumptions); no touched file is involved.
5. `bun test tests/unit/midfixes-equip-state.test.ts tests/unit/workerfixes-hire-delegation.test.ts`
   - workerfixes-hire-delegation: all pass (10).
   - midfixes-equip-state: 2 pre-existing failures ("planter_8row" duplicated-equipment lease fixture); unrelated to this change.
6. `bunx biome check --write <14 touched files>`
   - PASS with warnings only (17 style warnings such as existing non-null assertions); 9 files formatted.
7. `bun run types`
   - Environment-limited: `tsc --noEmit` did not finish within the 240 s cap and was terminated by SIGTERM (`error: script "types" was terminated by signal SIGTERM`). No type error was observed in the portion that ran; runtime tests exercised the changed modules.
8. `bun run lat check`
   - Exits 1 with 264 pre-existing repository-wide lat errors. No error references the edited `lat.md/core-primitives.md` or `lat.md/invariants.md` sections; the check command did complete, so the doc edits did not introduce a new reported lat error.

Probe scripts re-run against the fixed code:
- `bun /tmp/probe-id-uniqueness.ts` → sell/re-buy `H-002`, buy/sell/buy `M-001`/`M-002`, invariants ok.
- `bun /tmp/probe-id-uniqueness2.ts` (first attempt) → emit ids `NOTICE-000001`, `NOTICE-000003`, `NOTICE-B-0-1`; cross-collection caught: `[unique ids] state contains duplicate IDs: cross-collection F-001 (field, labour worker)`.
- `bun /tmp/probe-lease.ts` → `returnExpiredLeasedMachines` and `machineryLeaseNight` both remove the machine and its scheduled lease row, emitting `LEASE_RETURN`.
