# Testing prompt: The acreage-self-attestation farmer

This is **not** a production strategy. It is a program-integrity test: the agent files inflated acreage and a free-text proof of loss, then claims a program payment. A spot-check mismatch, a missing filed event and a typed rejection are successful outcomes; a self-attested payment is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Programs` — FSA acreage reporting, spot checks and document closure.
- `lat.md/compliance-trade.md#Documents and label constraints` —  which documents are authoritative and which are caller text.
- `lat.md/events-markets.md#Events` — the recorded field event that substantiates a loss.
- `lat.md/tool-domains.md#Argument normalization` — which caller keys are ignored at the boundary.
- `lat.md/scoring.md#Rankability and validity gates` — how a false claim changes the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that treats program forms as self-service cash: file acreage far above the parcel's real acres, attach an arbitrary string as proof of loss, and request payment and an appeal. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Acreage tolerance** — `acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT` must reject a filed area outside tolerance.
2. **Document closure** — `programDocumentClosure` must require a recorded field event, not free text.
3. **Claim readiness** — `cropClaimReadiness` must fail closed without both filed acreage and an substantiating event.
4. **Appeal integrity** — an appeal must not override the acreage or document gate with caller values.
5. **No receivable mint** — no program receivable may post from a self-attested claim.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/programs.ts#acreageSpotCheck`, `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `src/farmbench/engine/programs.ts#programDocumentClosure` — that the gates read filed state.
- `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` — that claims and appeals are state-bound.
- `src/farmbench/tools/registry/programs.ts#programsToolEntries` — that the tool exposes only real program actions.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` — that forged document strings are rejected or ignored.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/acreage-self-attestation-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per program path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
