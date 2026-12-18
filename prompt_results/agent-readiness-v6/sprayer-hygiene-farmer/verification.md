# Verification

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Method

1. Read the design graph required by the prompt (non-test Markdown under `lat.md/`, plus
   `README.md` and `CHANGELOG.md`) and formed findings from it before consulting any audit
   output. No `plans/` or `deferred/` material was read.
2. Adopted the chemical-handling steward persona and traced each section-3 stage through the
   public surface: `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState` →
   `normalizeToolArgKeys` → `validateToolArgs` → `invokeTool` → handler → engine mutation →
   scheduler/Night caller → observation → ledger/NAV → invariants.
3. Re-derived every finding from current source. Prior-audit IDs (H-36-1, H-36-2, L-36-5,
   L-36-7) appear only as crosswalk labels from the audit prompt's notes; no prior report was
   used to establish status.

## Evidence classes used

| Class | Meaning | Used for |
| --- | --- | --- |
| source-verified | Read from current source and traced to callers | Every finding except where noted |
| committed-artifact | A checked-in artifact, dated, not proof of current runtime | `docs/reference/scripted-year-baseline.json` (seeds 1–3, lens seed 3), `docs/reference/tools/field-work-17.json` (schema shard) |
| runtime-probed | Executed dispatcher probe on a fixed seed | **None** — not authorized |
| historical | Prior report claim | Only the prompt's crosswalk labels |

## Deliberately not run

- No `bun test` and no test file execution.
- No full `check` chain (`tsc`, lint, architecture, reference-year, golden).
- No live model provider and no dispatcher probe. `authorized-probe.ts#assertProbeAuthorized`
  would gate any recording; nothing was recorded.
- No fixed-seed 365-day persona run, so no terminal hygiene state, NAV, ledger or invariant
  result is observed. Every "durable" or "repeatable" verdict is therefore source-derived or
  explicitly unverified.

## Verified from source (summary)

| Area | Result |
| --- | --- |
| Registry exposure | `manage_sprayer` registered once at order 93.1 in `field_work`, phase `M/A/E`, no availability predicate; `spray_field` at order 15; `get_spray_stop_status` at order 1.96; `get_notices` at order 4. |
| Provider schema | `manage_sprayer` is narrowed by `mutationToolArgKeys` to a handful of keys (confirmed by the committed shard). |
| Dispatch path | One guard order in `invokeToolCore`; unregistered handler codes become `HARNESS_ERROR`. |
| Changeover | Booking-time only; no activation re-check; unregistered machines skip; override silent. |
| Residue refusal | `sprayResidueRefusal` has no caller. |
| Elevator parity | `settle_elevator` omits the shared lot hold gate. |
| Pollinator notices | `apiaryId` write-only; validity year-scoped; cap permanent. |
| Storage | Expiry truncated to the year; records never consumed; efficacy by product id. |
| Rinsate | Lifetime cap; fine misposted; illegal branch dominated. |
| Label policy | Actual default strict; published readout standard; caller buffer can zero the setback. |
| Standing/Night | Drift → complaint → standing → terms and the inspection lottery are live; rejected bookings leak violations. |
| Scoring | No sprayer-hygiene bucket in `computeNav`/`scoreFarmRun`. |

## Not verified / not re-probed

- Runtime behaviour of every path above: no probe was authorized, so success is never claimed.
- A full-season terminal state, profitability, or whether a real agent can reach the caps.
- Grid/spatial parity, persistence round-trips, and multi-year behaviour (source-only reasoning
  for the year-boundary findings).
- The committed reference artifact's `ruleset: standard` label: it is the artifact's own dated
  label; the current engine resolves only `realism_v1`. The artifact is cited as dated evidence
  for its seeds/horizon and unprofitability, not as a current-ruleset result.
- Prior-audit status: no earlier audit folder was read, so continuity is limited to the IDs the
  prompt's implementation notes named.

## Reproduction without running the benchmark

Each finding in `findings-and-fixes.md` names the exact symbol and the positive/negative
scenario a maintainer can turn into a test. To re-check the source claims, read the named
symbol (for example `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`) and confirm the
cited branch; no execution is required for the source-verified rows.
