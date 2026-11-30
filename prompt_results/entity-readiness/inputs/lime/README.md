# Lime — individual-entity audit index (renewed 2026-11-30)

## Overall verdict

**Partially functional.** Core gap now: Low — Low — [Low] fallback schemas over-advertise ignored arguments.

Lime identity, purchase, rate-bound application and pH→quality channel are live. Three findings remain; two stale fertilizer findings were removed as inapplicable.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

pH response is state-derived with a live incorporation lag: a surface pass credits ~30% now (`registry-work-order-lime.ts` 181-182, `crop-operations.ts` 435-438) and a later tillage pass takes full credit (`crop-operations.ts` 1468+); no caller can supply a free pH label.

## Stage index

[Stage 1 — Identity and catalog](stage-01-identity-catalog.md) · [Stage 2 — Purchase and inventory](stage-02-purchase-inventory.md) · [Stage 3 — Application mechanics](stage-03-application-mechanics.md) · [Stage 4 — Best and worst use](stage-04-best-worst-use.md) · [Stage 5 — Interaction with the enterprise](stage-05-enterprise-effect.md) · [Stage 6 — Observation and alerts](stage-06-observation-alerts.md) · [Stage 7 — Failure modes and recovery](stage-07-failure-recovery.md) · [Stage 08 — Profit, invariants and repeatability](stage-08-profit-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass | one registry entry; catalog-backed identity |
| Reachable | Pass | cash/inventory/phase gates |
| Executed | Partial | handlers live |
| Effective | Partial | pH/yield channel live |
| Observable/recoverable | Pass | status + specific rejection codes |
| Settled/durable | Pass | one posting; state survives tick |
| Repeatable/economical | Not verifiable | no runtime season |

## Ranked findings

- **F-L0 [Medium]** "only catalog soil amendment" premise is stale; lime unit unresolved
- **F-I5 [Medium]** economic viability not established
- **F-I4 [Low]** fallback schemas over-advertise ignored arguments

## Now-fixed items (no longer reproduce on current source)

None — no prior finding was resolved by a current-source fix.

**Count:** 3 active finding(s); 0 resolved since the prior pack.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — [Low] fallback schemas over-advertise ignored arguments.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-I4` — Low — Low — [Low] fallback schemas over-advertise ignored arguments
- `F-I5` — Medium — Medium — [Medium] economic viability not established
- `F-L0` — Medium — Medium — [Medium] "only catalog soil amendment" premise is stale; lime unit unresolved

Resolved since the prior audit:

- F-I1/F-I2 inapplicable — **Re-verified fixed:** lime is a soil amendment with its own rate/spreader checks, not a fertilizer expiry path; `LIME_HOPPER_CAPACITY_KG`/`LIME_PH_CEILING` (`registry-work-order-lime.ts`) bound rate and window

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
