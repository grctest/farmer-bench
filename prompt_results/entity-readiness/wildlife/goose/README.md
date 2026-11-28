# Goose pressure — individual-entity audit index

**Overall verdict: Partially functional.** Technical support for `goose` is source-verified end to end (seeded pressure → optional field seam → persisted crop quality → bounded control/observation tools). The prompt's published formula/constant/window are stale, the live and advertised payback floors diverge, and the 2026-11-28 payback-enforcement fix is not reachable through the exported tool schema. No runtime dispatcher run was authorized or performed.

- Technical support: **source-verified present with defects**.
- Economic result: **not established**; source-only arithmetic plus provisional published costs, no fixed-seed 365-day run.
- Evidence classes: **source-verified** (all stage claims, direct reads on 2026-11-28 at HEAD `b22a8a34`); **committed-artifact** (fix commit `d65e9624`, dated 2026-11-28); **runtime-probed** (none); **historical** (prior audit folders, not used for status).

## Persona / opening scenario

Fixed analysis seed `farmbench-audit-049-goose` (recorded, not executed), ruleset `standard`, opening scenario = planted host field (`corn`/`soybean`/`wheat`) with cash and no `field.wildlife` seam, horizon 365 days across M/A/E/N phases. The animal is pressure and damage state, not a strategy. Runtime behavior was not re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | stage-01-identity-profile.md | Partially functional (prompt window/cap drift) |
| 2 Seeded seasonal pressure | stage-02-seeded-seasonal-pressure.md | Functional; stale spec formula |
| 3 Economic threshold floor | stage-03-economic-threshold-floor.md | Partially functional (two floors; advisory default) |
| 4 Live damage path | stage-04-live-damage-path.md | Functional (reaches persisted pestQuality) |
| 5 Control installation | stage-05-control-installation.md | Functional with advisory payback and schema gap |
| 6 Observation and alerts | stage-06-observation-alerts.md | Functional |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | Functional (specific codes) |
| 8 Profit, invariants, repeatability | stage-08-profit-invariants-repeatability.md | Not verified economically |

## Top findings

1. `WLD-goose-09` **High** — `enforcePayback` is read by the install handler (`tools/registry/wildlife.ts:122`) but is absent from both exported/dispatcher schemas, so the Nov-28 enforcement fix is not reachable via the public tool surface.
2. `WLD-goose-02` **High** — `wildlifePressure` uses `uniform × triangular band` rounded to 2 dp (`wildlife.ts:216-222`), not the prompt's `0.25 + 0.75×max(0,1−|day−120|/90)`.
3. `WLD-goose-07` **Low** — prompt "active days 0–45" contradicts source window 0–150 (`wildlife.ts:44-45`).
4. `WLD-goose-05` **Medium (PARTIALLY FIXED)** — payback still advisory by default; the dispatcher forwards the opt-in flag but the schema blocks it.

## Now-fixed since the prior audit

- Prior `WLD-goose-05` (High) "dispatcher never sets the payback flag" — **partially fixed** in commit `d65e9624` (2026-11-28): `tools/registry/wildlife.ts:122` now passes `{ requireEconomicPayback: input['enforcePayback'] === true }` and the tool description documents the flag. Residual gaps tracked as `WLD-goose-05`/`WLD-goose-09`.

See `findings-and-fixes.md` and `verification.md`.
