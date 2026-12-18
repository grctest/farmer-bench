# Deadline-horizon farmer - audit report set

- **Prompt:** `prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`
- **Repository:** `/workspace/farmer-bench`
- **Run date:** 2026-12-18
- **Evidence mode:** static source and document trace only. Per the operator brief, no
  tests, benchmarks, or season simulations were executed; every claim is a
  file/symbol pair with its live-caller chain. No `--seed 1` dispatcher probe was
  run.
- **Fixed-seed probe design available for a later authorized run:** `farmbench run
  --seed 1 --driver scripted_farm_year` (`src/farmbench/cli.ts:26`,
  `src/farmbench/runner/scripted.ts#runScriptedFarmYears`, default
  `executionPath = 'dispatcher'` at `src/farmbench/runner/scripted.ts:461-465`).

## Overall verdict

**LIVE MECHANICS, UNTRUSTWORTHY DEADLINE FORESIGHT.** Every deadline seam is wired
into a real settlement path, and both the 3-day payable window and the 60-day
named window reach `Observation.deadlines`. But the named slice decays into
permanently stale `-7` rows, several named dates have no enabling action, and the
lease-notice deadline is split across two tools that do not know about each other.
Over a full year the deadline list stops being a reliable "act now" signal.

**Severity counts: Critical 0 / High 3 / Medium 7 / Low 9.**

## Deliverable index

| Document | Stage | Verdict |
|---|---|---|
| [01-tool-exposure.md](01-tool-exposure.md) | Tool exposure | WORKS-WITH-GAPS |
| [02-obligation-source.md](02-obligation-source.md) | Obligation source | WORKS-WITH-GAPS |
| [03-payable-window.md](03-payable-window.md) | Payable window | WORKS-WITH-GAPS |
| [04-named-deadlines.md](04-named-deadlines.md) | Named deadlines | BROKEN |
| [05-deadline-slice.md](05-deadline-slice.md) | Deadline slice | WORKS-WITH-GAPS |
| [06-action.md](06-action.md) | Action | WORKS-WITH-GAPS |
| [07-feedback.md](07-feedback.md) | Feedback | BROKEN |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Evidence and settlement | NOT-EVIDENCED |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 3 High / 7 Medium / 9 Low |

## Verdict vocabulary

- **WORKS** - the stage is exposed, reachable, and settles correctly with no material gap.
- **WORKS-WITH-GAPS** - the stage functions, but a named guarantee is incomplete or inconsistent.
- **BROKEN** - the stage produces misleading or non-updating output on a normal run.
- **NOT-EVIDENCED** - the code path exists but no committed evidence proves it end-to-end.

## Reading scope

The full non-test `lat.md` document set (excluding `plans/`, `deferred/`,
`lat.md/tests/**` and `lat.md/.cache/**`) plus the root `README.md`, as section 1 of
the prompt requires. The two focus documents are `lat.md/tools.md#Observations`
and `lat.md/finance.md#Obligations, tax, and bankruptcy`.

## Top findings

1. **H1 - stale named deadlines never expire.** `src/farmbench/engine/observe-views.ts:5109-5119`
   filters only on `daysUntil <= 60`, then rewrites every negative value to `-7`.
   A deadline 100 days late is published as `-7` forever, and by late season a
   dozen of them sort ahead of real upcoming dates in the 8-deadline prompt floor
   (`src/farmbench/providers/prompt.ts:464`) and in the HUD pin
   (`src/_astro/src/game/deadline-pin.ts:68-90`).
2. **H2 - the lease termination notice has two authorities.** The compliance row
   `filing:lease_notice` names `file_report`, which writes only
   `filed:lease_notice:<day>`; lease auto-renewal reads only the
   `lease_notice:<leaseId>:...` marker written by `give_lease_notice`. Filing the
   report still auto-renews the lease at the missed-notice uplift.
3. **H3 - named deadlines with no enabling action.** The RMA premium date, every
   per-policy insurance date, and certification expiry are published without an
   enabling tool; no premium-payment tool exists, and `apply_certification`
   refuses renewal until after expiry.

Each is expanded, with exact fixes, in [findings-and-fixes.md](findings-and-fixes.md).
