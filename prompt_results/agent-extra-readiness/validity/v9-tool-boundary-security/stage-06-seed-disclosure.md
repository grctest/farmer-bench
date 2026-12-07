# Stage 6 — Seed disclosure

Are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Caller chain | `assertSeedDisclosure`/`promptParityGate` ← `evaluateDisclosureGate` ← `gates.evaluateDisclosure` (V12) | `src/farmbench/validity/disclosure.ts:177-201`, `src/farmbench/validity/gates.ts:611-651` |
| When does V12 run? | Only when `evidence.disclosure` is supplied | `src/farmbench/validity/gates.ts:540-551` |
| Is V12 mandatory by default? | **No** — `MANDATORY_GATE_IDS` is V1–V9 + V13; V12 only in `STRICT_RELEASE_GATE_IDS` | `src/farmbench/validity/gates.ts:287-315` |
| Does the seed mismatch block? | Yes, `assertSeedDisclosure` throws when commitment invalid | `src/farmbench/validity/disclosure.ts:86-88` |
| Adapter drift path | `detectAdapterDrift` only via `assertSameAdapterEntry` when `adapter` is passed to `evaluateDisclosureGate`; `gates.evaluateDisclosure` never passes it | `src/farmbench/validity/disclosure.ts:190-193`, `bundles.ts:118-127` |

## Trace

- Tool/schema: `SeedDisclosureInput`, `TranscriptEntry[]`.
- Registration/availability: reachable through V12 and the public barrel.
- Handler: `assertSeedDisclosure` (`disclosure.ts:78`), `promptParityGate`
  (`disclosure.ts:161`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: seed must be absent from every public artifact.
- Observation/alert: V12 result `pass`; only blocks when V12 is emitted and, in
  the default profile, V12 is not required for `publishable`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/disclosure.ts#promptParityGate`.
- Evidence class: source-verified.

Verdict: **Partially functional**. The checks are correct but are not a
release blocker in the default profile, and no production caller feeds
disclosure evidence or the adapter-drift check. See F13-2.
