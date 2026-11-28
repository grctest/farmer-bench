# Findings and fixes — Food-safety residue lab

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| L-1 | Low | 1 | Prompt cites residueTestRequired/residueTestOutcome as exposed tools; they are engine helpers |
| L-3 | Low | 8 | cancel_residue_test cannot cancel a pending test because tests are synchronous |

## L-1 — Prompt cites residueTestRequired/residueTestOutcome as exposed tools; they are engine helpers (Low)

**Evidence (source-verified).** `engine/food-safety.ts#residueTestRequired:42` and `#residueTestOutcome:132` are exported engine functions. The registered tools are run_residue_test, cancel_residue_test and clear_honey_residue in `tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`.

**Fix (exact file/symbol).** Update the audit prompt and lat.md/tool-catalog.md to cite the registered tool names, keeping the engine symbols as implementation authorities.

**Positive regression scenario.** Provider schemas list only the three registered tool names, each with a live handler.

**Negative regression scenario.** No alias or shadow registration is introduced by the documentation fix.

## L-3 — cancel_residue_test cannot cancel a pending test because tests are synchronous (Low)

**Evidence (source-verified).** `tools/registry/food-safety-residue-lab.ts#cancelResidueTest:256-297` only returns UNKNOWN_LOT or ALREADY_TESTED; run_residue_test persists and charges in one synchronous call (:109-201), so there is never a pending lab request to cancel.

**Fix (exact file/symbol).** Rename the action to get_residue_result (read-only) or implement a real staged lab request with a due day and cancel marker before the fee posts.

**Positive regression scenario.** A caller sees a clear no-pending-result response, or a staged request can be cancelled without a fee.

**Negative regression scenario.** Cancelling never erases a persisted result or refunds a fee for a completed screen.

## Now-fixed items (stale findings resolved in current source)

### H-1 — Agent-invocable residue test could not produce a positive screen and zeroed the fine — FIXED

**Evidence (source-verified).** `tools/registry/food-safety-residue-lab.ts#runResidueTest` now computes `withdrawalActive` (:103-108) and passes it to `residueTestOutcome` (:128-135), so the 0.65 withdrawal risk can yield a RESIDUE outcome; it persists `fineCents: result.fineCents` (:142) and posts a once-per-lot 30,000c fine through the ledger (:168-201), with `fineCents` in `ignoredResultArgs` (:29). The engine constants RESIDUE_TEST_FEE_CENTS=1_500 and RESIDUE_TEST_FINE_CENTS=30_000 remain state-derived.

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.
