# Entity readiness audit — farm security controls (infrastructure asset entity)
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: F-S1 — F-S1 [Medium] duplicate control install is not refused and stacks coverage; F-S2 — F-S2 [Medium] economic viability not established

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Overall verdict

**Partially functional.** Technical support: **Partially functional (one reachability gap)**. Economic viability: **Not verifiable; no fixed-seed 365-day dispatcher run**.

Priced controls, patrols and alarms reach a single live deterrence authority that changes realized Night theft loss. The advisory-only risk in the prompt does not reproduce; one duplicate-install gap remains.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

`theftDeterrenceFactor` is consumed by `finance/transfers-night.ts#theftNight` (155-184), so controls change realized cash loss rather than emitting a notice. Factor clamped to [0.05, 1].

## Stage index

[Stage 1 — Catalog identity](stage-1-catalog-identity.md) · [Stage 2 — Install](stage-2-install.md) · [Stage 3 — Patrol and alarm](stage-3-patrol-and-alarm.md) · [Stage 4 — Deterrence](stage-4-deterrence.md) · [Stage 5 — Settlement](stage-5-settlement.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass | one tool family; caller-declared control rejected |
| Reachable | Pass | cash, site, power and prerequisites enforced |
| Executed | Pass | install/patrol/alarm/investigate mutate state once |
| Effective | Pass | factor changes realized theft loss at Night |
| Observable/recoverable | Pass | status discloses factor/recency; investigation rejects stale id |
| Settled/durable | Partial | posting once; duplicate install not refused (F-S1) |
| Repeatable/economical | Not verifiable | cap exists; no runtime season |

## Ranked findings

- **F-S1 [Medium]** duplicate control install is not refused and stacks coverage
- **F-S2 [Medium]** economic viability not established

## Now-fixed items (no longer reproduce on current source)

None — no prior finding was resolved by a current-source fix.

**Count:** 2 active finding(s); 0 resolved since the prior pack.
