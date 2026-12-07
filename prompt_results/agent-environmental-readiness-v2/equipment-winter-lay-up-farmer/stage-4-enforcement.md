# Stage 4 — Enforcement (does lay-up actually protect?)

Storage must protect machines through winter, not just print a notice.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Protection predicate | `layUpProtectionActive` (year or through-year) | `src/farmbench/engine/machinery-system.ts:2351-2361` |
| Cover predicate | Shed must still exist and exceed failure threshold | `:2370-2381` |
| Cold-soak gate | `if (layUpCoverActive(...)) return machine;` | `:2563` |
| Fire ignition exemption | Laid-up machines skipped | `:1647` |
| Dispatch refusal | `MACHINE_LAID_UP` with `enablingTool: 'unlay_machine'` | `src/farmbench/engine/scheduler/machine-capability.ts:173-184` |
| Reversal tool | `unlay_machine`, priced 8,500c | `src/farmbench/tools/registry/machinery-logistics.ts:1626-1720` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `lay_up_machine` / `unlay_machine`.
- **Registration/availability:** both in the machinery registry.
- **Handler:** stamps and clears all lay-up fields the gate reads (`:1699-1717`).
- **Engine mutation:** protection is read by the Night cold-exposure pass; laid-up machines are excluded from
  the fire-ignition roll.
- **Scheduler/Night caller:** `applyMachineColdExposure` (`machinery-system.ts:2534-2611`); capability verdict.
- **Persisted state/invariants:** a shed sale must not leave a laid-up machine pointing at a missing shed
  (`src/farmbench/engine/state/invariants.ts:715`).
- **Observation/alert:** laid-up alert; `MACHINE_LAID_UP` refusal code.
- **Ledger/NAV:** no post from protection itself; unlay posts 8,500c.
- **Source symbol file:line:** `src/farmbench/engine/machinery-system.ts:2351-2381`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** Lay-up is not notice-only: it suppresses cold-soak and fire ignition, blocks dispatch, and can
be reversed at a price.
