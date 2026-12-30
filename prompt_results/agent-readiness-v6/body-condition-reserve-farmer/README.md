# Prompt: The body-condition and reserve farmer

Static audit report for `prompts/scenario-prompts/66-body-condition-reserve-farmer.md`, re-derived from the current source tree on 2026-12-29.

## Verdict

**Partially functional** — source-verified; runtime not re-probed.

- **Technical support: partially functional.** The reserve, condition-trend, Night-settlement, alert, ledger, NAV and invariant paths exist and are wired for the standard `herd` detail path. The observation's reserve/hunger/thirst read uses generic fixed thresholds instead of the catalog species need and live weather, `get_herd_status` does not expose the worst hunger/thirst tier or affected heads, and per-head nutrition attribution helpers are dead.
- **Economic result: not established.** No fixed-seed 365-day run was executed (no operator authorisation for a dispatcher probe); no persona profitability claim is made.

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
- **BC-02** — still open (Medium): standard `get_herd_status` never exposes the worst hunger/thirst tier or affected heads.

## Method

- Work was source-first: `lat.md/` design docs, `README.md` and `CHANGELOG.md` were read first, then the current owner of every symbol named in the prompt was re-read in `src/`.
- Every symbol anchor named in the prompt was resolved to a current source file, export, and caller count (see `verification.md`).
- No source, tests, catalogs, configuration or `lat.md/` files were modified. No live model provider was invoked.

