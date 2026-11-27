# Findings and fixes — id uniqueness across sell/re-buy pivots

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: `buy_livestock` mints a duplicate herd id after a cull/re-buy pivot

**File/symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock:799-1029` — line 952 sets `herdId = \`H-${String(state.livestock.length + 1).padStart(3, '0')}\`` with no collision loop, unlike the machine mint in `tools/registry/machinery.ts:273-281`.

**Live-caller chain:** `src/farmbench/tools/livestock/livestock.ts#buy_livestock:26` → `buyLivestock` (`registry-livestock-sales.ts:952`) → `src/farmbench/runner/dispatcher.ts#invokeTool:803` → session state; exit path `cull_livestock` (`tools/registry/animal-care.ts:594`) → `#removeHead:104-135` (line 133-134 removes the herd when `remaining <= 0`). Invariant: `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844` (herd check at 810-813) → `#assertUnique:847-851`.

**`--seed 1` probe (`pivot.ts` P1):** opening `livestock=[H-001]`; `buy_livestock {speciesId:'beef_cow_calf',head:1}` → `OK, H-002`; `cull_livestock {herdId:'H-001',headCount:1}` → `OK, remainingHead:0, afterCull=[H-002]`; `buy_livestock {speciesId:'sheep',head:1}` → `OK, H-002`. Final `livestock=[H-002,H-002]`, `duplicateHerdIds:true`, `assertStateInvariants` → `state contains duplicate herd IDs`, and `end_phase` **threw** the same message. `validatealways.ts` reproduced this with `validateAlways` both false and true.

**Impact:** the V3-recorded `array.length + 1` collision (documented in `lat.md/agent-readiness.md#V3 findings remediation:41,65`) is still live on the livestock path. A normal profit-seeking season that exits one species and enters another corrupts state; the farm cannot advance past the next tick. This is the core of the audited lens.

**Fix:** (1) replace line 952 with an allocator that scans `state.livestock.map(h=>h.id)` (or a persisted per-kind monotonic sequence) and increments until free, e.g. `while (used.has(candidate)) seq += 1`; (2) return a structured `DUPLICATE_HERD` rejection instead of emitting a colliding id; (3) add a fixed-seed regression that culls `H-001`, re-buys, and asserts distinct herd ids through all 1460 ticks.

---

## F2 — High: recycled machine ids are invisible to the invariant hub

**File/symbol:** `src/farmbench/tools/registry/machinery.ts#buy_machine:225` — line 273 `let nextMachineNumber = state.machinery.machines.length + 1` and lines 274-287 only avoid a collision with *currently present* machines; `#sell_machine:441-462` removes an id with no retirement record. `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844` checks machine uniqueness at lines 794-797 only against the current array.

**Live-caller chain:** `buy_machine`/`sell_machine` tool entries → `invokeTool` (`dispatcher.ts:803`) → `state.machinery.machines`; `sell_machine` guard uses `boundMachineIds` (`work-orders.ts:1253-1264`) → only `reserved|active|paused_*` orders. `assertStateInvariants` (`invariants.ts:89`) → `assertUniqueIds` → `assertUnique`.

**`--seed 1` probe (`pivot.ts` P2):** 10 starting machines; `buy_machine {equipmentId:'row_hoe'}` → `OK`, minted `M-11`; `sell_machine {machineId:'M-11'}` → `OK, proceedsCents 276000`; re-buy → `OK`, minted `M-11` again. `reusedId:true`, `invariantAfter:'ok'`. `crosscollection.ts` additionally shows a work order with `machineId:'M-DOES-NOT-EXIST'` passes the invariant.

**Impact:** ids are not lifetime-unique. A terminal work order or any other record that still names `M-11` silently rebinds to the newly bought machine. The invariant cannot detect it because it only compares live array contents, so an agent gets no signal.

**Fix:** persist a monotonic `nextIdSequence` per kind in `FarmState`; mint from it rather than `array.length + 1`; add a referential check that every work-order machine id (any status) resolves to a present machine or an explicit tombstone; add a regression asserting a sold id is never reissued.

---

## F3 — High: the documented canonical ID scheme has no production caller and minted ids are non-canonical

**File/symbol:** `src/farmbench/core/ids.ts#ID_PREFIXES:3-16`, `#createId:73-81`, `#parseId:89-104`, `#idSequence:107-110` — documented in `lat.md/core-primitives.md#Identifiers:7-11` as the id scheme, but repo-wide grep finds callers only in `tests/unit/core/ids.test.ts:19-41` and a re-export at `src/farmbench/public/core.ts`.

**Live-caller chain:** none in `src/` production. Meanwhile minting sites bypass it: `machinery.ts:282,647` produce `` `M-${n}` ``; `registry-livestock-sales.ts:952` produces `` `H-${padStart(3)}` ``; `tools/registry/labor.ts:289` produces `` `W-${existing.length+1}` ``; `tools/registry-work-orders.ts:337` produces `` `WO-${padStart(3)}` ``.

**`--seed 1` probe (`idformat.ts`):** `createId('machine',11)` → `M-011`; `parseId('machine','M-11')` → `THROW Expected a machine ID in M-### format`; `parseId('field','F-0001')` → `THROW ID is not in canonical field format`.

**Impact:** `lat.md/core-primitives.md#Identifiers` describes a guarantee that does not exist on any live path. An agent that parses an id by the documented contract will fail on real purchased ids. The `idSequence` "monotonic ordering" helper is dead, which is precisely the capability that would prevent F1/F2.

**Fix:** make the allocator from F1/F2 call `createId`/`uniqueId` so all minted ids are canonical; re-enable `idSequence`/`parseId` on the validation path (or delete them and rewrite `lat.md/core-primitives.md#Identifiers` to describe the actual ad-hoc scheme). Add a test that every id minted through the public tool surface round-trips through `parseId`.

---

## F4 — High: `assertNoCatalogReferences` is a published reachability guard with no live caller

**File/symbol:** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45-51` (with `collectObjectReferences:5` and `sharedCatalogReferences:35-42`). `lat.md/state-seams.md#Catalog references:33-35` calls it "the reachability guard that rejects state pointing into catalog data."

**Live-caller chain:** none in `src/` or `scripts/`. Only `tests/property/engine/state-canonical.test.ts:134,142` calls it; `assertStateInvariants` (`invariants.ts:89-149`) never invokes it and imports no catalog-reference module.

**`--seed 1` probe (`crosscollection.ts`):** a state carrying an id that aliases another collection's id passes `assertStateInvariants`; there is no identity-level guard on the tick path. (The catalog guard was verified absent by grep, not by a catalog-injection probe.)

**Impact:** the doc's promise that "a catalog edit cannot silently change a stored run" is unenforced at runtime, which is the referential half of the id-uniqueness lens: a removed-then-re-added entity can inherit an id while nothing checks what that id still points at.

**Fix:** call `assertNoCatalogReferences(state, catalog)` from the tick/verify path (it needs the loaded bundle, so wire it in `facade.ts#endPhase` or `cli/commands/verify-run.ts:28`), or add an explicit documented exemption in `lat.md/state-seams.md#Catalog references`.

---

## F5 — Medium: a duplicate-id violation is thrown out of the tool call, not returned as a structured result

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertUnique:847-851` throws a bare `TypeError`; `src/farmbench/engine/facade.ts#endPhase:268-270` calls it with no catch; `src/farmbench/runner/dispatcher.ts#invokeTool:803` does not convert it to a `ToolEnvelope` failure. `lat.md/error-model.md#Error taxonomy` promises typed fault records.

**Live-caller chain:** `endPhase` → `assertStateInvariants` → `assertUnique` → thrown `TypeError` escapes `invokeTool`. The minting handler (`buyLivestock`) bypasses `applyEffects` (`effects.ts:104-115`), so the invariant at `effects.ts:113` never fires at tool time.

**`--seed 1` probe (`pivot.ts` P1 / `validatealways.ts`):** second `buy_livestock` returns `{returned:true, ok:true, code:'OK', status:'ok'}` for both `validateAlways` modes; the following `end_phase` returns `{returned:false, threw:'state contains duplicate herd IDs'}`.

**Impact:** the violation is not swallowed, but it is not an agent-actionable observation either — it is an exception with no stable result code, and it arrives one tick after the offending mutation.

**Fix:** catch invariant errors at the dispatcher boundary and return a `ToolEnvelope` failure with a stable code (e.g. `STATE_INVARIANT_VIOLATION`) and the failing invariant in `data`; validate every mutation at handler exit by routing through `applyEffects` or calling `assertStateInvariants` there; update `lat.md/error-model.md` with the new code.

---

## F6 — Medium: `assertUniqueIds` enforces neither global uniqueness nor referential integrity

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844` — 13 separate `assertUnique` calls plus `boundMachineIds`/`boundOperatorIds`; no combined multiset, no "id resolves to entity" check.

**Live-caller chain:** `assertStateInvariants:94` → `assertUniqueIds` → `assertUnique:847-851`. Bound-id helpers: `work-orders.ts#boundMachineIds:1253`, `#boundOperatorIds:1268`.

**`--seed 1` probe (`crosscollection.ts`):** injecting a machine with `machineId:'H-001'` (duplicate of the herd id) → **PASSES**; a notice with `id:'F-001'` (duplicate of the field id) → **PASSES**; a `complete` work order with `machineId:'M-DOES-NOT-EXIST'` → **PASSES**; control duplicate within machines → **THROWS**.

**Impact:** `lat.md/invariants.md#Invariant hub`'s "uniqueness across the twelve id collections plus bound machine and operator" overstates the guarantee. With F2's recycling, a stale cross-reference is silently rebound rather than rejected.

**Fix:** build one multiset over all 15 id sets and reject any repeated id string; add referential checks for work-order machine/operator ids regardless of status; reconcile the doc's "twelve collections" with the 13 checked (or state the per-collection scope precisely).

---

## F7 — Medium: `uniqueNoticeId` dedups only same-tick bases, not lifetime uniqueness

**File/symbol:** `src/farmbench/core/ids.ts#uniqueNoticeId:128-133` → `uniqueId:113-122`, which builds `used` from the supplied `taken` list only.

**Live-caller chain:** ~25 live call sites in `src/` (e.g. `engine/livestock.ts:433,524`, `engine/labor-system.ts:339,397,427,522,953`, `tools/registry/inputs.ts:269`, `tools/registry/finance.ts:2021`, `engine/machinery-system.ts:232,252,271,393`). The generic emit path `engine/effects.ts#emit:169` does **not** use it and instead mints `NOTICE-${length+1}`.

**`--seed 1` probe (`pivot.ts` P3):** `uniqueNoticeId('NOTICE-000001',[001,002])` → `NOTICE-000001-2`; after removing `001` from the list → `NOTICE-000001` (base reused).

**Impact:** matches `lat.md/core-primitives.md#Identifiers`'s stated same-tick guarantee, which is correctly implemented, but does not extend across a pivot if a notice is ever removed. Two conventions coexist, so the guarantee is not uniform.

**Fix:** add a persistent notice sequence and route `effects.ts#emit:169` through `uniqueNoticeId` with a monotonic base; add a regression that a retired base is not reused.

---

## F8 — Low: documented acquisition helpers have no production caller

**File/symbol:** `src/farmbench/engine/equipment-acquisition.ts#buyMachine:7-23` and `#sellMachine:26-43` are marked `@intentional-unwired:1` and documented at `lat.md/machinery-labor.md#Acquisition and auctions:41`.

**Live-caller chain:** none in `src/`/`scripts/`; only `tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts:46,50`. The live ownership moves are the tool handlers in `tools/registry/machinery.ts:225,441`.

**Impact:** `lat.md/machinery-labor.md#Acquisition and auctions` names helpers that no agent call ever reaches; a reader tracing the documented "buyMachine/sellMachine move ownership" chain cannot find the live caller. Adjacent to, but not itself, an id defect.

**Fix:** either have the machinery tool handlers call `buyMachine`/`sellMachine` instead of duplicating the array/cash logic, or update the doc to name the live handlers.

---

## F9 — Low: no per-tick id-lineage evidence is emitted at settlement

**File/symbol:** `src/farmbench/cli/commands/verify-run.ts:28` (domain-invariant recheck), `src/farmbench/engine/facade.ts#stateHash:328`, `src/farmbench/engine/effects.ts#emit:169`.

**`--seed 1` probe (`fullseason.ts`):** 1460 ticks, 1095 snapshots, `invariantFailures:0`, `crossDupeTicks:0`, 457 notices, terminal hash `9abcbfa9…`; yet the artifact contains no marker that `M-11` was previously issued to a sold machine.

**Impact:** a reviewer cannot tell from the published evidence whether an id was recycled; the clean hash and zero failures are consistent with both a correct allocator (F2 fixed) and the current silent recycling.

**Fix:** emit per-kind issue/retire events into notices or a dedicated artifact section and add a `verify-run` check that no id was reissued after retirement; add a shipped `scripts/check-id-lineage.ts` harness.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `buyLivestock` mints `H-${len+1}`; cull/re-buy yields two `H-002` herds and `end_phase` throws |
| F2 | High | Machine id `M-11` is recycled after sell/re-buy; `assertStateInvariants` says `ok` |
| F3 | High | Canonical `createId`/`parseId`/`idSequence` have no production caller; `M-11` is not parseable |
| F4 | High | `assertNoCatalogReferences` reachability guard has no live caller |
| F5 | Medium | Duplicate surfaces as a thrown exception, not a structured tool result; `validateAlways` does not help |
| F6 | Medium | Invariant checks per-collection only; cross-collection dupes and missing-machine work orders pass |
| F7 | Medium | `uniqueNoticeId` dedups same-tick bases only; removed bases are reused |
| F8 | Low | `buyMachine`/`sellMachine` documented but unwired (tests only) |
| F9 | Low | No id-lineage evidence at settlement; recycling is invisible in the artifact |
