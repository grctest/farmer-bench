# fertilizer-p2o5 / fertilizer-k2o — individual-entity audit index (renewed 2026-11-30)

## Overall verdict

**Partially functional.** Core gap now: High — High — [High] product expiry is a caller-supplied label with an override.

P/K identity, purchase, conversion and application are live. Four findings remain; the stale nitrogen-retention finding was removed as inapplicable.

## Persona and evidence basis

Fixed seed: `farmbench` (the `automation.ts` default used by `runNightAutomations`); ruleset: `standard`; opening scenario: canonical opening state; horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no operator authorization). Design-doc reads (`lat.md/*.md`, `README.md`, `CHANGELOG.md`) and direct `src/` reads dated 2026-11-28 are **source-verified**; prior audit packs are **historical/committed-artifact**; nothing is **runtime-probed**. Source-derived arithmetic can prove a defect or impossibility, never dispatcher success or entity profitability.

Removal ≈0.40 P2O5 and 0.30 K2O per corn bushel. Runoff thresholds `PHOSPHORUS_RUNOFF_THRESHOLD_KGHA=12` / `POTASSIUM_RUNOFF_THRESHOLD_KGHA=90` (`soil.ts` 1240-1242) live via `phosphorusPotassiumRunoffKgHa` (1251-1282).

## Stage index

[Stage 1 — Identity and catalog](stage-01-identity-catalog.md) · [Stage 2 — Purchase and inventory](stage-02-purchase-inventory.md) · [Stage 3 — Application mechanics](stage-03-application-mechanics.md) · [Stage 4 — Best and worst use](stage-04-best-worst-use.md) · [Stage 5 — Interaction with the enterprise](stage-05-enterprise-effect.md) · [Stage 6 — Observation and alerts](stage-06-observation-alerts.md) · [Stage 7 — Failure modes and recovery](stage-07-failure-recovery.md) · [Stage 08 — Profit, invariants and repeatability](stage-08-profit-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass | one registry entry; catalog-backed identity |
| Reachable | Pass | cash/inventory/phase gates |
| Executed | Partial | handlers live; expiry/rate/retention gaps |
| Effective | Partial | soil state changes; input label gaps remain |
| Observable/recoverable | Pass | status + specific rejection codes |
| Settled/durable | Pass | one posting; state survives tick |
| Repeatable/economical | Not verifiable | no runtime season |

## Ranked findings

- **F-I1 [High]** product expiry is a caller-supplied label with an override
- **F-I2 [Medium]** no hard upper bound on application rate
- **F-I4 [Low]** fallback schemas over-advertise ignored arguments
- **F-I5 [Medium]** economic viability not established

## Now-fixed items (no longer reproduce on current source)

None — no prior finding was resolved by a current-source fix.

**Count:** 4 active finding(s); 0 resolved since the prior pack.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: High — High — [High] product expiry is a caller-supplied label with an override.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-I1` — High — High — [High] product expiry is a caller-supplied label with an override
- `F-I2` — Medium — Medium — [Medium] no hard upper bound on application rate
- `F-I4` — Low — Low — [Low] fallback schemas over-advertise ignored arguments
- `F-I5` — Medium — Medium — [Medium] economic viability not established

Resolved since the prior audit:

- Retention knob — **Re-verified fixed:** `nitrogenRetentionForApplication` (`fertilizer.ts`) bounds retention; P/K ignore it by design — F-I3 was inapplicable, not a source fix

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
