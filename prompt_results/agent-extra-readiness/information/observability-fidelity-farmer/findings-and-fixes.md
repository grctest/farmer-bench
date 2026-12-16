# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: `reportKey` is an unsalted hash of the run seed

- Where: `src/farmbench/runner/observability.ts#applyObservability` computes `reportKey = canonicalHash(observabilityReportKey({ level, seed }))` and `observabilityReportKey` is `` `${level}:${seed ?? 'default'}` `` (lines 194, 278–280); the seed is `session.run.seed` at both live callers (`src/farmbench/providers/prompt.ts` line 540, `src/farmbench/runner/dispatcher-transcript.ts` line 91).
- Why it matters: the stated purpose is grouping without exposing the seed, but `canonicalHash` is a plain SHA-256 over canonical JSON. Anyone who can guess candidate seeds can test them offline against the published `reportKey`. The season seed commitment is salted for exactly this reason (`src/farmbench/engine/season-seed.ts#commitSeasonSeed`).
- Fix: key the report on the level alone, or hash a per-run random salt plus the level; never hash the raw seed without a secret salt. If grouping needs a stable id, use the already-public run id.

## F2 — LOW: noisy herd health is not clamped

- Where: `observability.ts#transformHerds` (lines 119–149) adds `noise(..., 3)` to `healthPct` without bounding to 0..100, while the invariant hub bounds persisted `healthPct` to 0..100.
- Why it matters: a read can publish an impossible 101.5% or a negative value, which an agent may treat as corruption.
- Fix: clamp with `Math.max(0, Math.min(100, ...))`.

## F3 — LOW: the ambiguous alert names no enabling tool

- Where: `observability.ts#ambiguousAlerts` (lines 162–177) pushes `observability:ambiguous-alert` with no `enablingTool`, unlike every engine alert.
- Fix: add `enablingTool: 'scout_field'` or `get_observation` so the caution is actionable.

## F4 — LOW: `noisyScalars` does not gate all scalar noise

- Where: `projectValue` object branch (lines 435–446) scales keys in `NOISY_NUMERIC_KEYS` whenever the level is `noisy`; `noisyScalars` only gates primitive leaf values (lines 411–425).
- Fix: rename the option (`noisyLeafScalars`) or honour it in the object branch too.

## F5 — LOW: `missing` leaves sibling totals as an inference channel

- Where: `observability.ts` missing branch (lines 242–274) drops records from fields/herds/workOrders/notices and only recomputes their own counts; totals such as NAV and other aggregates stay at the reported values (the note says so).
- Why it matters: an agent can subtract the visible entries from a total to infer the count of omitted records, though not their contents.
- Fix: either recompute dependent totals from the visible subset (and mark them partial) or say explicitly that totals include omitted records (already noted) - the first is more honest.

## F6 — LOW: delayed view keeps the current-day transcript

- Where: `applyObservability` delayed branch empties `activity.postings`/`activity.events` but keeps `activity.transcript` (lines 213–239), while `applyAgentObservability` lists `transcript` among `CURRENT_DAY_KEYS` and withholds it (lines 283–289, 431–434).
- Fix: decide one contract; if the transcript is current-day evidence, withhold it in both paths.

## Suspected seam verdict

The suspected seam (fidelity leaking into tool payloads or alerts) is **partially confirmed at the presentation layer only**: read-tool payloads and the added ambiguous alert are level-dependent by design, but no fidelity value reaches canonical state or settlement (state commits before projection). F1 is the one genuine disclosure concern.
