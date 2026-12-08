# Capacity-rebind farmer

Audit of one narrow slice: buying machines or hiring crew actually rebinds
dispatch slots through the public tool surface and a 365-day season.

- Prompt: `prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md`
- Source: `src/farmbench`; design docs: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`
- Fixed setup: seed 42, `realism_v1`, opening `standard diversified farm`, horizon 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## Overall verdict

**Partially functional -> Partially functional (unchanged; F03-1 re-graded
Medium -> Low).** The suspected seam does *not* hold: `runScheduler`
recomputes `capacityResourcesForState(state, ...)` on every tick
(`scheduler/index.ts:684`), and `get_action_capacity` does the same
(`tools/registry/scheduler.ts:199-212`), so buying a machine or hiring crew
rebinds slots within the same session. One edge case remains: when the owned
fleet becomes empty, the machine count falls back to the published
`DEFAULT_CAPACITY_RESOURCES` floor (1), which can leave a phantom machine slot
after selling the last machine.

Enhancement pass: confirmed 2, corrected 1, invalidated 0, new 0. The original
"stale session snapshot" description of F03-1 was corrected: `createSession`
stores the caller-supplied base (`dispatcher.ts:380`, `:436`), which live callers
leave as the published default, so the fallback is a constant floor of 1 rather
than the old fleet size.

## Technical vs economic result

- Technical: live rebinding works; the empty-fleet fallback can over-report
  machines.
- Economic: the lens is capacity, not profitability. No profit claim is made.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | `stage-1-orientation.md` | Functional |
| 2 Baseline capacity | `stage-2-baseline-capacity.md` | Functional |
| 3 Phase capacity | `stage-3-phase-capacity.md` | Functional |
| 4 Capacity purchase | `stage-4-capacity-purchase.md` | Functional |
| 5 Rebinding | `stage-5-rebinding.md` | Functional |
| 6 Default fallback | `stage-6-default-fallback.md` | Partially functional |
| 7 Throughput check | `stage-7-throughput-check.md` | Partially functional |
| 8 Evidence and settlement | `stage-8-evidence-settlement.md` | Partially functional |

Findings: `findings-and-fixes.md` (0 Critical, 0 High, 0 Medium, 3 Low after the
enhancement pass; originally 1 Medium, 2 Low).
Verification: `verification.md`.
