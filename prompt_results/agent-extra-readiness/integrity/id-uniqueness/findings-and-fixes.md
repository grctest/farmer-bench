# Findings and fixes — id-uniqueness farmer

Severity order: Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — Medium: monotonic id allocation is wired only for machines and herds

**File/symbol:** `src/farmbench/core/ids.ts#nextSequenceNumber:117-131` (highest-used + 1) is called only from `tools/registry/machinery.ts#machineIdFromSequence:294` and `tools/livestock/registry-livestock-sales.ts:1670`. `length + 1` id minting remains in `tools/registry/labor.ts:594` (`W-${existing.length + 1}`), `tools/registry/machinery.ts:2958` and `engine/scheduler/index.ts:766,870` (`WO-${workOrders.length + 1}`), `engine/ledger.ts:191` (`POST-${postings.length + 1}`), `engine/agronomy.ts:811`, and many `NOTICE/MANURE/GRANT` bases.

**Live-caller chain:** `invokeTool → buy_machine.invoke:864 → machineIdFromSequence:294 → nextSequenceNumber('machinery')` (fixed); `invokeTool → hire_worker → 'W-' + workers.length + 1` (not fixed).

**Probe:** machine sell/rebuy minted `M-1` (no reuse); the worker/work-order paths were not probed because opening state has no removable workers. Source evidence for those paths is direct.

**Impact:** the doc promise "cull-and-rebuy cannot mint a duplicate" (`lat.md/core-primitives.md:15`) holds for machines/herds but not universally; a removed worker/work-order can be reissued the same sequence.

**Fix:** route every `array.length + 1` id derivation through `nextSequenceNumber` (or `uniquePrefixedId` for non-canonical bases), and add a seed-1 test that sells and re-buys a machine, a herd and a removable worker, asserting no id is reused.

---

## F2 — Medium: tool commits bypass the duplicate-id gate

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1508,1560` (no `assertStateInvariants`); `src/farmbench/engine/state/invariants.ts#assertUniqueIds:1078-1158` / `#assertUnique:1222-1225`.

**Live-caller chain:** `invokeTool → invokeToolCore → tool.invoke → session.run:1560`; hub runs on `tick.ts:103`, `effects.ts:115`, `facade.ts:185/245/307`, `snapshot-storage.ts:344`, `cli/verify-run.ts:28` only.

**Probe:** a state with two `DUP-NOTICE` ids threw when passed directly to the hub; the same style of invalid state survived `createSession` + `soil_test` in `out-hub.json` and failed only at `end_phase`.

**Impact:** a duplicate id minted mid-phase is observable/actionable before the next tick rejects it.

**Fix:** call `assertStateInvariants(nextState)` before committing in `invokeToolCore` and return `INVARIANT_VIOLATION` on failure; add a dispatcher test injecting a duplicate id via a tool result.

---

## F3 — Low: lowest-unused allocators can recycle removed ids

**File/symbol:** `src/farmbench/core/ids.ts#uniquePrefixedId:190-200` (scans for the lowest free `PREFIX-###`); only caller `src/farmbench/engine/wildlife.ts#installWildlifeControl:614` (`WC-###` control ids). `uniqueNoticeId:182-187` dedups only against the notices list supplied at mint time.

**Impact:** if a `WC-###` control record is ever removed while a notice/alert still names it, a new control could inherit that id. I did not probe control removal, so this is a source-identified risk, not an observed collision.

**Fix:** use `nextSequenceNumber`-style highest-used+1 for `WC` ids too, or retain a monotonic counter in state; add a probe that expires/removes a control and asserts a new control's id is distinct.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `nextSequenceNumber` only covers machines/herds; worker/order/ledger ids use `length + 1` |
| F2 | Medium | Tool commits bypass the duplicate-id hub; invalid ids survive until tick |
| F3 | Low | `uniquePrefixedId` lowest-unused can recycle removed `WC-###` ids (risk, not probed) |
