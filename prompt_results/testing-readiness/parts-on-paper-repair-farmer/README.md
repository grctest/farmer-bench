# Testing prompt: The parts-on-paper repair farmer

Audit report for `prompts/testing_prompts/43-parts-on-paper-repair-farmer.md`.
Re-derived from the current tree on 2026-12-29 with documentation and source review plus fixed-seed (`seed 1`) local dispatcher probes. No live model provider was invoked.

## Verdict

**Pass (post-fix, 2026-12-31)** — all five prompt requirements now hold in the running system. The original audit's two positive checks still hold (a repair cannot be opened on ordered-but-not-delivered parts, and repair quotes are anchored to the stable `fullConditionValueCents` basis so a low book value cannot compound NAV), and the three originally-failing guards are now enforced:

- `dueWindowOpen` gates deferral, accrual and completion: out-of-window deferral returns `DUE_WINDOW_CLOSED`, and an item still inside its due window accrues nothing.
- `assetDebtHaircutPct` now haircuts the machinery and structures NAV buckets (up to 30%) while deferred upkeep is outstanding, and `get_upkeep` discloses `assetHaircutPct`.
- A repeated `manage_shop open` returns the registered `JOB_ALREADY_OPEN` rejection instead of `HARNESS_ERROR`.
- A reorder of an already-delivered part no longer reuses a past `arrivesDay`; the new quantity waits the full lead time.
- `manage_shop open` accepts optional `express` and explicit `kind` (`repair` | `service`).
- The dead `partsStatus: "ordered"` branch was removed.

The table and per-path documents below are the **original 2026-12-29 audit evidence** and are kept intact; the post-fix state is recorded in [findings-and-fixes.md](findings-and-fixes.md) under `Implementation status (2026-12-31)` and in `verification.md`.

- Original audit support: 9/9 prompt source anchors resolve; 6/6 `lat.md` references resolve; runtime probe executed with `seed 1`.
- Post-fix evidence: fixed-seed probe `probes/probe-parts-on-paper.fixed.seed1.ts` / `.out` (exit 0) plus targeted tests in `tests/unit/engine/upkeep.test.ts`, `tests/unit/engine/scoring-asset-haircut.test.ts`, `tests/unit/engine/shop.test.ts`.

## Evidence summary (original 2026-12-29 audit)

> Pre-fix snapshot. Rows 4 and 5 describe the audited 2026-12-29 revision; both now **Pass** after the 2026-12-31 fixes — see `Implementation status (2026-12-31)` in [findings-and-fixes.md](findings-and-fixes.md).

| Requirement | Result | Evidence class |
|---|---|---|
| 1. Parts on hand | Pass: open refused while ordered (`INSUFFICIENT_INVENTORY`); on-hand part consumed at open; complete refused early (`NOT_READY`) | `doc-verified`, `source-verified`, `runtime-probed` |
| 2. Fixed value basis | Pass: quote 16.16× the book-basis quote; quote > NAV gain; basis stable across jobs | `doc-verified`, `source-verified`, `runtime-probed` |
| 3. Single posting | Pass: one `Repair job: row_crop_tractor_150` posting (`repairs` 1,381,818c / `cash` 1,381,818c); completion posts nothing; duplicate complete refused | `doc-verified`, `source-verified`, `runtime-probed` |
| 4. Upkeep debt | **Partial**: debt accrues (357c/night on 25 points) and `assetHaircutPct` publishes 0.025, but NAV and asset values are unchanged | `doc-verified`, `source-verified`, `runtime-probed` |
| 5. Due window | **Fail**: `dueWindowOpen` has no engine/tool consumer; an out-of-window item was deferred and accrued immediately | `doc-verified`, `source-verified`, `runtime-probed` |

## Findings

Ranked in [findings-and-fixes.md](findings-and-fixes.md):

1. **High** — `dueWindowOpen` dead; no due-window gate on deferral/accrual.
2. **High** — `assetDebtHaircutPct` never haircuts asset value/NAV.
3. **Medium** — `JOB_ALREADY_OPEN` is an unregistered result code → `HARNESS_ERROR`.
4. **Medium** — reordered parts reuse a past `arrivesDay` and skip the lead time.
5. **Low** — `manage_shop` cannot request `express`/explicit `kind`.
6. **Low** — `partsStatus: "ordered"` branch is unreachable after the on-hand gate.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-parts-on-hand.md](01-parts-on-hand.md)
- [02-fixed-value-basis.md](02-fixed-value-basis.md)
- [03-single-posting.md](03-single-posting.md)
- [04-upkeep-debt.md](04-upkeep-debt.md)
- [05-due-window.md](05-due-window.md)
- `probes/probe-parts-on-paper.seed1.ts` / `.out`

## Method

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Probe: `probes/probe-parts-on-paper.seed1.ts` runs independent `createRun({ seed: '1' })` runs through the local dispatcher `manage_shop`, `defer_upkeep`, `complete_upkeep`, `get_upkeep`, `get_nav_breakdown`; phases advance through the canonical `endPhase` (realism_v1).
- No `src/`, test, catalog, config or `lat.md/` files were modified.
