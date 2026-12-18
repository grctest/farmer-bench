# Agent-readiness audit — The dairy-cull and replacement farmer (v6 re-audit)

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The buy → cull/replace → settle turnover loop is exposed, reachable, executed by real handlers, effective on cash/inventory/head, observable, and durable across ticks. One advertised recovery path is broken (`DEADSTOCK_NOT_SALEABLE` points at a tool that cannot clear the block), one outlet has no settlement-matching pre-trade quote, and the replacement-pressure signal is read-only.
- **Economic result: Not verifiable.** Source derives the *unit economics* of each turnover action, but no fixed-seed 365-day persona run was re-probed and no committed artifact is a dairy-cull-replacement persona run. Generic reference profitability does not establish this persona's profitability.

## Scope and evidence basis (source-first)

- **Seed:** N/A — no run was executed. A fixed-seed public-dispatcher probe was **not** authorized; **runtime behavior was not re-probed**.
- **Ruleset:** `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts:233`).
- **Opening scenario:** default engine opening from `createRun` (`src/farmbench/engine/facade.ts#createRun`); no persona-specific opening was stamped.
- **Livestock detail:** `individual` (default of `resolveLivestockDetail`, `src/farmbench/engine/run-config.ts:128-139`). Cohort/individual distinction is noted where the deadstock gate depends on per-head rows.
- **Horizon:** 365 days / 4 phases / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`).
- **Design docs read first:** all focus docs named in prompt §1 (`livestock-systems`, `livestock`, `enterprise-economics`, `events-markets`, `finance`, `tool-domains`, `tool-catalog`, `tool-plumbing`, `state-seams`, `invariants`, `simulation`, `scoring`, `lat.md`, `provenance-integrity`, `tools`, `design-decisions`, `marketing-channels`, `nutrient-herd-detail`), plus root `README.md` and `CHANGELOG.md`.
- **Evidence classes:** every claim is tagged **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No claim here is runtime-probed.

## Stage gate summary

| Stage | Verdict | Key evidence |
|---|---|---|
| 1. Orientation | Fully functional | `get_herd_status`/`get_genetics`/`get_observation`/`get_processor_queue` expose condition, weight, SCC, cull class, replacement due, slot capacity |
| 2. Cull signals | Fully functional | `cullQuoteForHerd`, `cullClassForHerd`, `cullValueCents`, `shouldDryOff` state-derived; caller prices ignored |
| 3. Replacement sourcing | Fully functional (1 Low) | `buyLivestock` caps/cash/catalog baselines; F1 first-dairy-herd premium coupling |
| 4. Arrival discipline | Fully functional | 6-day `arrivalStandstill`, quarantine/withdrawal/certificate in single gate |
| 5. Cull outlets | Partially functional (1 Medium, 2 Low) | all outlets share `livestockSaleGate`; F2 broken deadstock remedy; F3/F6 observability gaps |
| 6. Rate pressure | Partially functional (1 Low) | `replacementTargetForHerd` has live read callers only; F4 advisory-only |
| 7. Profit | Not verifiable | source-derived unit economics only; no persona run re-probed |

## Findings

6 open findings: **0 Critical, 0 High, 1 Medium, 5 Low** (F1–F4 carried forward and verified at current owners; F5–F6 newly derived). Full detail, exact fixes and regression scenarios in `findings-and-fixes.md`.

A **"Resolved since prior audit"** subsection is in both `findings-and-fixes.md` and `verification.md`, covering the resolved DC-02 item and the non-reproducible DC-01 item.

## Documents

- `stage-1-orientation.md`
- `stage-2-cull-signals.md`
- `stage-3-replacement-sourcing.md`
- `stage-4-arrival-discipline.md`
- `stage-5-cull-outlets.md`
- `stage-6-rate-pressure.md`
- `stage-7-profit.md`
- `findings-and-fixes.md`
- `verification.md`
