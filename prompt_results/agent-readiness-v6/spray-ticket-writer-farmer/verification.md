# Verification — spray-ticket writer farmer audit (v6 re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `compliance-trade.md`, `scheduler.md`, `weather.md`, `scoring.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Direct source reads and symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` (`tools/registry.ts`), `validateToolArgs` (`runner/tool-validation.ts`), `normalizeToolArgKeys` (`tools/registry-types.ts`), `invokeTool` (`runner/dispatcher.ts`), `createSprayWorkOrder`/`extractSprayTicketFields`/`sprayTicketCompleteness`/`scoreSprayTicketInstruction`/`sprayTicketDriftMultiplier`/`applySprayTicketDriftTerm`/`priceSprayStopBreach`/`weatherForSprayStop`, `applySprayWorkOrder`, `runScheduler`, `evaluateVerificationCheck`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` — **source-verified**.
- Checked the counterfactual harness (`runner/lifecycle-drivers-environmental.ts:1639-1648`) and `CHANGELOG.md:16` for the strict-ticket lane — **committed-artifact**.
- Prior `agent-readiness-v6/spray-ticket-writer-farmer/` findings used only as **historical** leads.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no explicit operator authorization) — runtime behavior is **not runtime-probed**; no runtime success is claimed.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — read directly from current `src/` or `lat.md/` on 2026-11-29.
- **committed-artifact** — read from a checked-in catalog/CHANGELOG/reference artifact (dated evidence, not proof of today's runtime behavior).
- **runtime-probed** — reserved; not used (no authorized probe).
- **historical** — prior report content, used only as a lead.

## Finding-status changes versus the prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| T-01 blank/vague tickets book and run | still open; strict mode is proxy-only | source-verified / committed-artifact |
| T-02 breach priced at completion | still open; new compliance violation path at `compliance.ts:785` | source-verified |
| T-03 wording advisory | still open | source-verified |
| T-04 buffer caller-overridable | still open | source-verified |

No `lat.md/` changes were made, so `lat check` was not run. No project files outside the eight assigned `prompt_results/agent-readiness-v6/` folders were modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/spray-ticket-terms.ts#sprayTicketCompleteness callers (154, 337) only price drift and build audit input; no booking gate. New/relevant symbols: `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#DRIFT_RISK_TOLERANCE`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/registry-work-order-activation.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
