# Rabbit/Rabbits pressure — individual-entity audit index

**Overall verdict: Partially functional.** Technical support for `rabbit` pressure is source-verified end to end (seeded pressure -> optional field seam -> persisted crop quality -> control and observation tools). The prompt's published constants/formula are stale against current source, the economic payback gate is advisory by default, and no runtime dispatcher run was authorized or performed.

- Technical support: **source-verified present** with defects (see below).
- Economic result: **not established**; source-only arithmetic plus published provisional costs, no fixed-seed run.
- Evidence classes used: source-verified (all claims here), historical (prior audit folders, not consulted for status), runtime-probed (none).

## Persona / opening scenario

Fixed analysis seed `farmbench-audit-049-rabbit`, ruleset `standard`, opening scenario: planted `alfalfa, soybean, wheat` host field with cash and no wildlife seam; horizon 365 days / four phases. No probe executed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | stage-01-identity-profile.md | Partially functional (prompt constants stale) |
| 2 Seeded seasonal pressure | stage-02-seeded-seasonal-pressure.md | Functional with doc drift |
| 3 Economic threshold floor | stage-03-economic-threshold-floor.md | Partially functional (two thresholds; advisory gate) |
| 4 Live damage path | stage-04-live-damage-path.md | Functional (reaches persisted crop quality) |
| 5 Control installation | stage-05-control-installation.md | Functional with advisory payback |
| 6 Observation and alerts | stage-06-observation-alerts.md | Functional |
| 7 Failure modes and recovery | stage-07-failure-recovery.md | Functional (specific codes) |
| 8 Profit, invariants, repeatability | stage-08-profit-invariants-repeatability.md | Not verified economically |

## Top findings

1. `MAX_WILDLIFE_DAMAGE_SHARE` is **0.18**, not the prompt's 0.4 (wildlife.ts:147) — Medium.
2. `wildlifePressure` is `uniform draw x triangular seasonal band`, not `0.25 + 0.75x(...)` (wildlife.ts:216-222) — High (stale spec).
3. Tool-disclosed payback threshold differs from the live damage floor and payback is advisory-only in the dispatcher (wildlife.ts:386,445-455; tools/registry/wildlife.ts:117-122) — Medium/High.

See `findings-and-fixes.md` and `verification.md`.
