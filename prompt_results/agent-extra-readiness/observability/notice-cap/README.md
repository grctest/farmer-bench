# Prompt: The notice-cap farmer

Audit of `prompts/extra-prompts/observability/02-notice-cap-farmer.md` against the 2026-12-29 tree. Lens: notice truncation, id sorting and counting are live, observable and honest for an AI agent playing a seed-1 farm through the public dispatcher.

## Verdict

**Ready** — the engine-side notice cap (`MAX_OBSERVED_NOTICES = 100`), id sort and merged `noticeCount` are live, deterministic and reconciled in a seed-1 dispatcher probe (natural notices reached 103 by day 23 and the observation showed 100 sorted ids with `noticesDropped: 3`). The provider prompt layer trims to 25 by actionable/pond/severity/recency ranking and now recomputes `noticesShown` and `noticesDropped` against `noticeCount` after trimming. Notices are ranked by the published `severity` field, so high-severity and actionable notices survive both caps; persisted notice history is bounded at 400 records on the Night tick; and dedup diagnostics use explicit event keys so legitimate `-2` collision suffixes are not misread as re-emission twins.

- Technical support: 3/3 cited source anchors resolved, and the cap/sort/count path was exercised with fixed-seed `--seed 1` dispatcher probes plus targeted regression tests for the fixes below.
- Economic result: not re-probed for a full 365-day year; the mechanic is view-only and does not settle, so profit impact is purely information loss.

## Evidence summary

| Check | Result |
|---|---|
| `get_observation` registered, routed, callable (seed 1) | Pass — code `OK` |
| Cap is a 100-notice slice | Pass — 130 → 100 shown, 30 dropped |
| Truncated slice is id-sorted | Pass — sorted at every probe and in the prompt |
| `noticeCount` = shown + dropped | Pass at observation level (130 = 100 + 30) |
| Count honesty in provider prompt | Pass — 25 shown, `noticesDropped` recomputed to the true gap, `noticesShown` published |
| Notices carry severity and cap ranking | Pass — `NoticeObservation.severity` published and ranked in both caps |
| Dropped notice can carry an enabling tool | Pass — actionable notices survive both caps ahead of passives |
| Dedup: unique ids, no collision | Pass — `noticeDedupReport` uses explicit event keys; regex false-positive removed |
| Notice history retention | Pass — Night tick bounds persisted notices to 400 |
| Year-scale evidence | Natural day-23 probe (103 notices, ~4.1/day); committed seed-1 reference artifact has no notice telemetry |

## Report contents

- [verification.md](verification.md) — evidence classes, probes, anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-tool-exposure.md](01-tool-exposure.md)
- [02-notice-production.md](02-notice-production.md)
- [03-cap-mechanics.md](03-cap-mechanics.md)
- [04-id-sort-semantics.md](04-id-sort-semantics.md)
- [05-count-integrity.md](05-count-integrity.md)
- [06-enabling-tool-loss.md](06-enabling-tool-loss.md)
- [07-dedup.md](07-dedup.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- Evidence classes: `source-verified` (code/doc trace), `runtime-probed` (fixed-seed `--seed 1` dispatcher runs), `injected-state-probe` (seed-1 run with a synthetic notice burst injected into `state.notices`), `committed-artifact` (committed seed-1 reference files).
- Full 365-day live runs were not feasible in this environment; the natural probe ran the seed-1 dispatcher to day 23 (103 notices) and the year-scale extrapolation is labelled as such.
- No files in `src/`, `tests/`, catalogs, config or `lat.md/` were modified during the audit. The implementation pass (2026-12-31) did modify those paths as listed in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
