# Crow pressure — individual-entity audit index

**Overall verdict: Partially functional.** Technical support for `crow` is source-verified end to end (seeded pressure → optional seam → persisted crop quality → bounded tools). The prompt's formula/constant/window are stale, the live and advertised payback floors diverge, and the 2026-11-28 payback-enforcement fix is not reachable through the exported tool schema. No runtime dispatcher run was authorized or performed.

- Technical support: **source-verified present with defects**.
- Economic result: **not established**; source-only arithmetic plus provisional published costs, no fixed-seed run.
- Evidence classes: **source-verified** (direct reads 2026-11-28, HEAD `b22a8a34`); **committed-artifact** (fix commit `d65e9624`, 2026-11-28); **runtime-probed** (none); **historical** (prior audit folders, not used for status).

## Persona / opening scenario

Fixed analysis seed `farmbench-audit-049-crow` (recorded, not executed), ruleset `standard`, opening scenario = planted host field (`corn`/`soybean`/`sunflower`) with cash and no wildlife seam, horizon 365 days / M-A-E-N phases. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | stage-01-identity-profile.md | Partially functional (prompt window/cap drift) |
| 2 Seeded seasonal pressure | stage-02-seeded-seasonal-pressure.md | Functional; stale spec formula |
| 3 Economic threshold floor | stage-03-economic-threshold-floor.md | Partially functional (two floors; advisory default) |
| 4 Live damage path | stage-04-live-damage-path.md | Functional |
| 5 Control installation | stage-05-control-installation.md | Functional with advisory payback and schema gap |
| 6 Observation and alerts | stage-06-observation-alerts.md | Functional |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | Functional |
| 8 Profit, invariants, repeatability | stage-08-profit-invariants-repeatability.md | Not verified economically |

## Top findings

1. `WLD-crow-09` **High** — `enforcePayback` is read by the handler (`tools/registry/wildlife.ts:122`) but absent from both exported/dispatcher schemas, so the Nov-28 enforcement fix is unreachable via the public tool surface.
2. `WLD-crow-02` **High** — pressure is `uniform × triangular band` rounded to 2 dp (`wildlife.ts:216-222`), not the prompt's `0.25 + 0.75×max(0,1−|day−200|/100)`.
3. `WLD-crow-07` **Low** — prompt "active days 40–140" contradicts source window 40–260 (`wildlife.ts:54-55`).
4. `WLD-crow-05` **Medium (PARTIALLY FIXED)** — payback advisory by default; dispatcher forwards the flag but the schema blocks it.

## Now-fixed since the prior audit

- Prior `WLD-crow-05` (High) "dispatcher never sets the payback flag" — **partially fixed** in commit `d65e9624` (2026-11-28): `tools/registry/wildlife.ts:122` forwards `enforcePayback`. Residual gaps tracked as `WLD-crow-05`/`WLD-crow-09`.

See `findings-and-fixes.md` and `verification.md`.
