# Prompt: The notice-cap farmer

Audit of `prompts/extra-prompts/observability/02-notice-cap-farmer.md` against the 2026-12-29 tree. Lens: notice truncation, id sorting and counting are live, observable and honest for an AI agent playing a seed-1 farm through the public dispatcher.

## Verdict

**Conditionally ready** — the engine-side notice cap (`MAX_OBSERVED_NOTICES = 100`), id sort and merged `noticeCount` are live, deterministic and reconciled in a seed-1 dispatcher probe (natural notices reached 103 by day 23 and the observation showed 100 sorted ids with `noticesDropped: 3`). The provider prompt layer then re-trims the list to the last 25 id-sorted notices **without recomputing** `noticesDropped`, `actionableNotices` or `noticesShown`, so the agent-facing prompt can claim `noticesDropped: 30` while 105 notices are actually missing. Notices still carry no severity field, so once actionable notices exceed the cap the dropped ones are arbitrary (they do carry enabling tools).

- Technical support: 3/3 cited source anchors resolved, and the cap/sort/count path was exercised with fixed-seed `--seed 1` dispatcher probes.
- Economic result: not re-probed for a full 365-day year; the mechanic is view-only and does not settle, so profit impact is purely information loss.

## Evidence summary

| Check | Result |
|---|---|
| `get_observation` registered, routed, callable (seed 1) | Pass — code `OK` |
| Cap is a 100-notice slice | Pass — 130 → 100 shown, 30 dropped |
| Truncated slice is id-sorted | Pass — sorted at every probe and in the prompt |
| `noticeCount` = shown + dropped | Pass at observation level (130 = 100 + 30) |
| Count honesty in provider prompt | **Fail** — 25 shown, `noticesDropped` still 30 (true 105), `noticesShown` absent |
| Notices have no severity field | Confirmed by type and probe |
| Dropped notice can carry an enabling tool | Confirmed when actionable > 100 (30/30 dropped actionable in burst) |
| Dedup: unique ids, no collision | Pass for `uniqueNoticeId`; latent false-positive in `assertNoticeStableIdReemission` |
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
- No files in `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
