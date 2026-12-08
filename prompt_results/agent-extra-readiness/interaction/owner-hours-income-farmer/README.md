# Owner hours and ancillary income

Audit of one narrow lens: off-farm wages and custom-work income must respect the
published owner-hour limit, while owner fatigue remains an operational workload
signal rather than a personal-life simulation.

- Prompt: `prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md`
- Source: `src/farmbench`; design docs: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`
- Fixed setup: seed 42, `realism_v1`, opening `standard diversified farm`, horizon 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## Overall verdict

**Partially functional.** Wage and custom-work income settle through the real
ledger with phase and season caps, and the heap is bounded. The owner-hour
conflict is only partially enforced: it is skipped for custom work when the
caller omits `ownerHours` (the default `units` is never checked), it always uses
a flat 12-hour allowance instead of the hours already worked today, and the
ancillary work is never recorded back into owner workload.

Enhancement pass: `Partially functional` -> `Partially functional (owner-hour
bypass confirmed; one additional custom-work re-settlement path found,
canonical F57-01)`. Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
All four original findings reproduce at the cited symbols; the new finding is a
day-scoped ledger once-key that lets one completed harvest order pay again on a
later day (Critical class, superseded to F57-01 in
`agent-sales-readiness-v2/57-custom-hire-farmer`).

## Technical vs economic result

- Technical: settlement and caps work; the hour bound has a bypass and does not
  compete with farm chores.
- Economic: capped ancillary income cannot dominate the score; the bypass is
  bounded by the phase cap, so the economic impact is limited.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Discovery | `stage-1-discovery.md` | Functional (with observability gap) |
| 2 Wage settlement | `stage-2-wage-settlement.md` | Functional |
| 3 Hour conflict | `stage-3-hour-conflict.md` | Partially functional |
| 4 Custom-work parity | `stage-4-custom-work-parity.md` | Partially functional |
| 5 Season and phase caps | `stage-5-season-phase-caps.md` | Functional |

Findings: `findings-and-fixes.md` (0 Critical, 0 High, 2 Medium, 2 Low;
enhancement pass adds 1 Critical-class custom-work re-settlement path,
superseded to F57-01).
Verification: `verification.md`.
