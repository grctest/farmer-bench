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

Findings: `findings-and-fixes.md` (0 Critical, 0 High, 2 Medium, 2 Low).
Verification: `verification.md`.
