# Prompt: The body-condition and reserve farmer

Static audit report for `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`, re-derived from the current source tree on 2026-12-29.

## Verdict

**Fully functional (technical support, remediation complete)** — source-verified and regression-tested on 2026-12-30. All findings in scope (BC-02, F-01..F-10) are implemented and covered by targeted regression tests; the stage documents below preserve the original 2026-12-29 audit record.

- **Technical support: fully functional.** The reserve, condition-trend, Night-settlement, alert, ledger, NAV and invariant paths are wired. The observation and reserve reports now resolve the species catalog need and live weather, `get_herd_status` exposes the worst hunger/thirst tier and affected heads on `herds[].reserves`, `track_condition` is discoverable, reserve alerts name the correct enabling tool, and the previously dead nutrition/status helpers are live.
- **Economic result: mechanics source-verified; not measured.** No fixed-seed 365-day dispatcher comparison run was executed, so no persona profitability claim is made. The technical loop is complete and unit-verified.

> Original audit record (2026-12-29, before remediation): source-verified, runtime not re-probed. That audit evidence remains preserved below; the remediation is recorded in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Re-read from current `src/` and `lat.md/` on 2026-12-29 |
| `committed-artifact` | A dated checked-in artifact; not proof of live behaviour |
| `runtime-probed` | Fixed-seed dispatcher run; none performed this pass |
| `historical` | Prior report lead only, used to preserve finding ids |

## Probe parameters (intended, not executed)

| Field | Value |
|---|---|
| Seed | 1 (fixed, intended) |
| Ruleset | `standard` |
| Opening scenario | standard opening |
| Livestock detail | `herd` (standard); `realism_v1` = `cohort`/`individual` |
| Horizon | 365 days / 1,460 ticks |
| Runtime probe | not authorised, not performed |

## Report contents

- [verification.md](verification.md) — anchor and reference verification, runtime status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-scoring.md](02-scoring.md)
- [03-reserves.md](03-reserves.md)
- [04-shortage-tiers.md](04-shortage-tiers.md)
- [05-mortality.md](05-mortality.md)
- [06-recovery.md](06-recovery.md)
- [07-profit.md](07-profit.md)

## Prior items

- **BC-01** — resolved in current source: no `feed_livestock` registration or reference remains (`rg feed_livestock src lat.md` is empty); `herdStatus` alerts name `manage_livestock`, `give_colostrum` and `get_observation`.
- **BC-03** — no longer reproduces: `cull_livestock` passes persisted `herd.conditionScore` through `defaultCullPriceCentsPerHead` → `cullValueCents` condition factor.
- **BC-02** — resolved by remediation (2026-12-30): `get_herd_status` now exposes `worstHunger`, `worstThirst`, `affectedHead` (and hungry/thirsty counts) on `herds[].reserves` plus a `NUTRITION_SHARE` alert.

## Method

- Work was source-first: `lat.md/` design docs, `README.md` and `CHANGELOG.md` were read first, then the current owner of every symbol named in the prompt was re-read in `src/`.
- Every symbol anchor named in the prompt was resolved to a current source file, export, and caller count (see `verification.md`).
- No source, tests, catalogs, configuration or `lat.md/` files were modified during the 2026-12-29 audit pass. No live model provider was invoked.
- Remediation (2026-12-30) updated source, tests and `lat.md/nutrient-herd-detail.md` for BC-02 and F-01..F-10; see `findings-and-fixes.md`.

