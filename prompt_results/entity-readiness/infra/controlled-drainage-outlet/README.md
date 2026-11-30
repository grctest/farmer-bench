# Entity readiness audit — controlled drainage outlet
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-D2 — F-D2 [Medium] economic viability not established

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional.** Technical support: **Fully functional (one Low observation drift)**. Economic viability: **Not verifiable; no fixed-seed 365-day dispatcher run**.

Outlet set/block actions are live, prerequisite-bound and persisted; retention reaches soil water, drainage coefficient, trafficability and yield factors through live callers. The prompt's "status flag nobody consumes" risk does not reproduce.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

`controlledDrainageRetention` is consumed by `agronomy-field-weather.ts` 253-272 and `tile-drainage.ts`; `buildObservation` discloses outlet mode/blocked state.

## Stage index

[Stage 1 — Identity and prerequisite](stage-1-identity-prerequisite.md) · [Stage 2 — Set outlet](stage-2-set-outlet.md) · [Stage 3 — Block](stage-3-block.md) · [Stage 4 — Physics](stage-4-physics.md) · [Stage 5 — Consequence](stage-5-consequence.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass | one outlet family, mode validated at the tool |
| Reachable | Pass | tile prerequisite and field id enforced |
| Executed | Pass | state-bound field write |
| Effective | Pass | retention/coefficient change soil water |
| Observable/recoverable | Partial | status tool omits outlet fields (F-D1) |
| Settled/durable | Pass | persisted on field; single flux writer |
| Repeatable/economical | Not verifiable | no runtime season |

## Ranked findings

- **F-D1 [Low]** `get_drainage_status` omits outlet mode, blocked state and retention
- **F-D2 [Medium]** economic viability not established

## Now-fixed items (no longer reproduce on current source)

None — no prior finding was resolved by a current-source fix.

**Count:** 2 active finding(s); 0 resolved since the prior pack.
