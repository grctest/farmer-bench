# Findings and fixes — Food-safety residue lab (re-run 3)

All findings below were re-derived from the current `src/` tree. Evidence classes: **source-verified** = direct read of the current symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not runtime proof; **historical** = prior-report pointer only; **runtime-probed** = fixed-seed dispatcher probe (none run). No runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| L-1 | Low | 1, 4 | Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are exported engine helpers, not registered tools. |
| L-3 | Low | 8 | `cancel_residue_test` cannot cancel a pending screen because a test is persisted and charged synchronously. |

## L-1 — Prompt cites engine helpers as exposed tools (Low)

**Evidence (source-verified).** `src/farmbench/engine/food-safety.ts#residueTestRequired:42` and `#residueTestOutcome:132` are exported engine functions with no registry entry. The registered tools are `run_residue_test`, `cancel_residue_test` and `clear_honey_residue` in `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries:362` (orders 63.71–63.73), spread once into `src/farmbench/tools/registry.ts#TOOL_REGISTRY:579`.

**Fix (exact file/symbol).** Correct the audit prompt and `lat.md/tool-catalog.md` to cite the three registered tool names, keeping the engine symbols as implementation authorities. No source change is required.

**Positive regression scenario.** Provider schemas (`registry.ts#exportToolSchemas:807`) list only the three registered tool names, each with a live handler.

**Negative regression scenario.** No alias or shadow registration is introduced by the documentation fix; `TOOL_BY_NAME` (registry.ts:636) still throws on duplicate names.

## L-3 — `cancel_residue_test` cannot cancel a pending screen (Low)

**Evidence (source-verified).** `src/farmbench/tools/registry/food-safety-residue-lab.ts#cancelResidueTest:256-297` returns only `UNKNOWN_LOT` (no persisted result) or `ALREADY_TESTED` (a completed result is kept). `runResidueTest` persists the result and posts the fee/fine in one synchronous call (:109-227), so there is never a pending lab request to cancel.

**Fix (exact file/symbol).** Either rename the action to a read-only `get_residue_result`, or implement a real staged request with a `dueDay` and cancel marker that gates fee posting (in `food-safety-residue-lab.ts`), so a cancellation before the due day is non-destructive and fee-free.

**Positive regression scenario.** A caller sees a clear no-pending-result response, or a staged request can be cancelled before its due day without any fee posting.

**Negative regression scenario.** Cancelling never erases a persisted result and never refunds a fee for a completed screen.

## Now-fixed / resolved items (no longer reproduce on current source)

### H-1 — Agent-invocable residue test could not produce a positive screen and zeroed the fine — FIXED (High)

**Evidence (source-verified).** `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` now computes `withdrawalActive` via `matchingWithdrawalActive` (:103-108) and passes it to `residueTestOutcome` (:128-135), so a withdrawal-backed draw can yield a `RESIDUE` outcome. It persists `fineCents: result.fineCents` (:142), posts the rule-derived 1,500¢ fee once (:145-167) and the 30,000¢ fine once per lot/year through `postLedgerEntry` (:168-227) guarded by `residueFinePosted`, and lists `fineCents` in `FORBIDDEN_RESULT_ARGS`/`ignoredResultArgs` (:24-35) so a caller cannot self-certify a pass. Engine constants `RESIDUE_TEST_FEE_CENTS=1_500` (`food-safety.ts:120`) and `RESIDUE_TEST_FINE_CENTS=30_000` (:112) remain state-derived.

This stale finding is no longer reported as an open gap; it is retained as a separately labelled now-fixed item so the re-run is auditable.

## Re-verified as functional (no finding)

- **Sale gates** (`food-safety.ts#traceabilityComplete:310`, `#apiarySaleBlocked:517`, `#residueSaleEligibility:462`) are live callers in `markets.ts`, `market-channels.ts`, `registry-livestock-sales.ts` and `registry-apiary-harvest.ts` — every outlet enforces the same lineage/residue/apiary state. **source-verified**.
- **Observation** — `w3-read-tools.ts#get_food_safety_status:402` publishes withdrawal, positive-screen, traceability and apiary-block state plus the fine constant and enabling tools. **source-verified**.
- **Settlement/scoring** — fees and fines post once via `ledger.ts#postLedgerEntry` and cash feeds `scoring.ts#scoreFarmRun`/`computeNav`; blocked lots are excluded from receivable value. **source-verified**.
- **Withdrawal clock** — `food-safety.ts#herdWithdrawalActive:54` is computed from treatment state and current ticks and is observed at `observability.ts:1445`. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks. Seed 1 is used only for source-level reasoning, never as proof of profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
