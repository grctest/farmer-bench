# Findings and fixes — fail-fast invariant hub

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 0, Low 3. Enhancement pass: unchanged (3 confirmed, 0 new).

---

## F-FF-01 — Summary invariant tier is dormant unless an env flag is set

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts:17-18,109-115`;
  `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`
- **Live-caller chain:** `runTick` → `if (FARMBENCH_VALIDATE_SUMMARY)` →
  `assertSummaryInvariants` + `assertNoticeStableIdReemission`.
- **Why:** the cheap O(1) tier (cash equality, safe-integer counters) exists but
  is off by default; the only default check is the full O(state) hub at Night
  and at tool dispatch. This is a deliberate perf tradeoff but means a
  mid-day engine tick does not get the cheap check.
- **Re-verified:** `src/farmbench/engine/tick.ts:17-18` (module-level env const,
  read once at import), `:109-115` (gated call); `src/farmbench/engine/state/invariants.ts:206-219`
  (cash equality and safe-integer counter checks); `runTick`'s full hub defaults
  to on at `tick.ts:116-118` (source-verified).
- **Exact fix:** enable the summary tier by default (call it unconditionally
  before the full hub) or document the env flag in `lat.md/invariants.md`.
- **Positive regression:** with the flag set, a mutated state whose
  `finance.cashCents` differs from the ledger throws
  `ledger cash must equal the finance cash balance`.
- **Negative regression:** with the flag unset, the same state passes the
  summary tier and is only caught by the Night/full hub.

---

## F-FF-02 — Typed canonical envelope has no production caller

- **Severity:** Low
- **Evidence class:** source-verified (grep)
- **File/symbol:** `src/farmbench/engine/state/canonical.ts#toCanonical`,
  `#parseCanonicalEnvelope`; persistence uses
  `src/farmbench/persistence/snapshot-storage.ts:335`.
- **Live-caller chain:** `model-canonical.ts` wrappers → tests only; no
  `parseCanonicalEnvelope` call in `src/farmbench` production paths.
- **Why:** the prompt asks whether `toCanonical` is the single authoritative
  envelope constructor at commit and read. It is not; `canonicalStringify` is
  the boundary serializer and `parsePersistedState` is the read validator.
  `lat.md/state-model.md#Canonical envelopes` already documents this, so it is
  a stale-expectation defect rather than corruption.
- **Re-verified:** `src/farmbench/engine/state/canonical.ts:17-22,35-60`; the
  only internal callers are `:26` and `:31`, and the `model-canonical.ts`
  wrappers (`:49-77`) have no caller in `src/farmbench` outside the module
  (grep); `src/farmbench/persistence/snapshot-storage.ts:332-349` uses
  `canonicalStringify` + digest + hub (source-verified).
- **Exact fix:** either wire `parseCanonicalEnvelope` into the snapshot read, or
  annotate both helpers `@intentional-unwired` and keep the doc wording.
- **Positive regression:** a reloaded payload wrapped by `toCanonical` is parsed
  by `parseCanonicalEnvelope` and its `kind`/`version` are validated.
- **Negative regression:** a corrupted persisted row still fails via digest +
  `assertStateInvariants`, so no data is silently accepted.

---

## F-FF-03 — Full hub is Night-only in the run loop (documented)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/facade.ts:333-338`
- **Live-caller chain:** `endPhase` → `validate = validateAlways ||
  clock.phase === 'night'` → `assertStateInvariants(run.state)` and
  `runTick(..., { validate })`.
- **Why:** sunrise/afternoon/evening ticks skip the full hub unless
  `validateAlways` is set. Agent-triggered `end_phase` is still checked by the
  dispatcher (`dispatcher.ts:1520`), but a direct facade caller on a non-Night
  phase gets no hub check.
- **Re-verified:** `src/farmbench/engine/facade.ts:333-339` (Night-or-flag
  condition, then the hub), `src/farmbench/engine/tick.ts:116-118`
  (`options.validate ?? true`), `src/farmbench/runner/dispatcher.ts:1518-1535`
  (tool-result check) (source-verified).
- **Exact fix:** none required for agent operations; optionally validate after
  every `end_phase` in the dispatcher (already true) and keep the facade comment
  as the documented contract.
- **Positive regression:** agent issues `end_phase` at sunrise with a corrupt
  mutation → dispatcher rejects with `INVARIANT_VIOLATION`.
- **Negative regression:** direct `endPhase` call at sunrise with the same state
  → no hub error until Night.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F-FF-01 | Low | Confirmed; note added that the env flag is read once at import |
| F-FF-02 | Low | Confirmed (typed envelope and its wrappers are unwired) |
| F-FF-03 | Low | Confirmed |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new. Runtime not re-probed.
