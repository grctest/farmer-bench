# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 4, Low 1.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**.

## I-01 (Medium) Machine ids recycle after a sale and stale references alias the new machine

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/machinery.ts#nextMachineId` (291-298), `#findEquipmentLoan` (354-358), `#equipmentLoanId` (246-248); `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (83-110); `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (835-964); `src/farmbench/engine/state/herd-state.ts#tankMachineId` (168).
- Why: `nextMachineId` takes `nextSequenceNumber('machine', live machines)` - one past the highest **live** id. Sell the highest machine and the next purchase mints the same id (the `nextMachineId` comment claims selling cannot reuse one, while `machinery.ts:246` says "machine id alone is reused after a sale"). `sellMachine` removes only the machine record; terminal work orders keep `machineId` (the hub requires bindings only for active/reserved), `herd.tankMachineId` is never resolved, and sprayer-hygiene rows persist. Worse, `cancel_order` on the re-bought machine calls `findEquipmentLoan(state, machineId)`, which prefix-matches the **old** machine's term loan and can reverse it, crediting cash.
- Exact fix: persist `machineIdSequence` and allocate with `nextSequenceAfter('M', taken, highWater)`, validated in the hub like `workOrderIdSequence`; resolve/clear stale references on sale; make `findEquipmentLoan` match an exact persisted loan id recorded on the machine, not a prefix.
- Regression: positive - buy M-00N (financed), sell it, buy again, then `cancel_order`: the new machine must not see the old loan; a terminal order's machine id must not resolve to a new machine. Negative - a normal buy/cancel flow.

## I-02 (Medium) Field ids recycle after a land sale; the allocator comment claims monotonicity

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/land-auctions.ts#nextFieldId` (42-49); `src/farmbench/tools/registry/leases.ts#nextFieldId` (274-282); field removal in `leases.ts` (1285).
- Why: both allocators compute `largest live F-n + 1`. Selling a parcel removes its fields (`fields: state.fields.filter(...)`), so the highest id is freed and re-minted on the next acquisition. The doc comment "Monotonic field id that survives sell-then-rebuy pivots" is false. Terminal work orders, scheduled items and lease/history references carrying the old field id then point at the new field.
- Exact fix: persist `fieldIdSequence` and use `nextSequenceAfter('F', taken, highWater)`; check it in the hub.
- Regression: positive - sell the highest field, acquire a new one, assert the new id is greater; negative - normal acquisition ordering.

## I-03 (Medium) `array.length + 1` id minting collides after settlement shrinks the array

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets.ts` (398, `SCHED-${state.scheduled.length + 1}`); same pattern at `src/farmbench/engine/postharvest.ts` (374), `soil-amendments.ts` (309, 464), `imagery.ts` (200), `value-added-processing.ts` (666), `tools/registry/manure.ts` (658), `tools/registry/operations.ts` (298), and dozens of others.
- Why: settlement removes scheduled/market items, so the list can be shorter than its highest numeric suffix (e.g. [SCHED-1, SCHED-3] after SCHED-2 settles). The next mint is SCHED-3, a duplicate. For `scheduled` the hub rejects the legitimate tool call with `VALIDATION_ERROR`; for collections outside the sweep the collision would be silent.
- Exact fix: mint with `nextSequenceAfter(prefix, taken, highWater)` or `uniquePrefixedId(prefix, taken)`; if the collection has no high-water seam, derive from the maximum numeric suffix (already what `uniquePrefixedId` does).
- Regression: positive - remove a middle item, mint again, assert a fresh id; negative - a normal place/settle/place sequence.

## I-04 (Medium) The hub's uniqueness sweep is incomplete and not cross-collection

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (1261-1348) vs `src/farmbench/core/ids.ts#ID_PREFIXES` (6-19); insurance policy minting `src/farmbench/tools/registry/insurance.ts` (352).
- Why: each list is checked separately (the same string in two collections passes), and the documented global namespaces for contracts (`C`), policies (`POL`), documents (`DOC`) and implements/attachments are not checked at all. Policy ids are minted from array length (`POL-${(policies?.length ?? 0) + 1}`) with only an `ALREADY_FILED` guard against current policies - safe only while policies are never removed. Zone ids (`Z-01`) are per-field and intentionally scoped, so any global check must exclude them.
- Exact fix: add one cross-collection uniqueness pass over the global id namespaces (excluding field-scoped zone ids and machine-scoped loan ids), and allocate policy ids from a persisted sequence.
- Regression: positive - a policy id duplicated with a contract id throws; negative - a valid multi-enterprise state passes.

## I-05 (Low) The notice stable-id reemission check runs only in the env-gated summary tier

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission` (63-86); `src/farmbench/engine/tick.ts` (109-115, `FARMBENCH_VALIDATE_SUMMARY` at 17-18).
- Why: the check that re-emitting one event key resolves to the same notice id (never a `-2` twin) is invoked only when `FARMBENCH_VALIDATE_SUMMARY=1`. By default the hub checks raw notice-id uniqueness only (`invariants.ts:1298-1301`), so the stable-id convention is not enforced in normal runs.
- Exact fix: call `assertNoticeStableIdReemission` from the full hub (or run the summary tier unconditionally), keeping the O(n) notice scan bounded by the notice cap.
- Regression: positive - a notices list with a suffixed twin of a stable key throws; negative - normal notices pass.

## Verified strengths (no finding)

- Within-list uniqueness for the primary collections runs on every validated tick (`invariants.ts:126,1261-1348`).
- Persisted high-water marks protect work-order ids (`invariants.ts:1310-1316`), apiary colonies (`invariants-livestock.ts:437-447`) and equipment loan ids (`machinery.ts:222-244`).
- Fired workers stay in state, so worker ids are not recycled (`labor.ts:1088-1105`).
- `uniqueNoticeId` checks the whole retained notice list (`ids.ts:136-145`).
