# Stage 2 - Capital / setup

Goal: build a protected structure, enable and adjust climate (vent/heat/closed), with capital and NAV-bearing records, field eligibility, frost buffer, Night energy billing, humidity drift and condition recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `build_protected_structure`, `manage_greenhouse enable/climate` (`greenhouseToolEntries`) | committed-artifact |
| Reachable | pass | needs cash and an eligible field; duplicate install rejected | committed-artifact |
| Executed | pass | `advanceGreenhouseNight` runs from `src/farmbench/engine/labor-system.ts:544` (owner-only farms included); `advanceProtectedNight` from `automation.ts:846` | source-verified (callers) |
| Effective | **partial** | Night energy posts a balanced cash entry only when cash covers it: `src/farmbench/engine/greenhouse-climate.ts:305` returns state unchanged when `cashCents < energyCents` | source-verified |
| Observable / recoverable | pass | climate status reports conditions and faults; controller faults book a 1,500 c residual where cash allows | committed-artifact |
| Settled / durable | pass | structure is a NAV-bearing asset with condition; capital posts once | committed-artifact |

## Trace

- Tools: `build_protected_structure`, `manage_greenhouse enable/climate`.
- Owner symbols: `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `#advanceProtectedNight`, `#protectedYieldFactor`, `#frostBufferC`; `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate`, `#advanceGreenhouseNight`.
- Night caller: `labor-system.ts:544`, `automation.ts:846`.
- Invariants: `assertGreenhouseState` in `invariants-extra.ts`.
- Ledger/NAV: structure asset, energy expense.

## Findings

- **GRH-06 (Medium)** energy is silently waived when cash is short. See `findings-and-fixes.md`.
