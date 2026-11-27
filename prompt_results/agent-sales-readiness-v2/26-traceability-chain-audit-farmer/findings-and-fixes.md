# Findings and fixes — traceability-chain-audit farmer

Severity-ranked, source-verified findings for the lot lineage and custody records should reduce sale risk and rejection lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**MOSTLY WORKS — lineage is a real sale gate and residue coupling is live; the persona's published counterfactual injects a synthetic NAV credit, and the prompt's cited symbol path is stale.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Medium** | Published counterfactual injects a synthetic traceability credit | 8 |
| F-02 | **Medium** | Prompt cites a stale path for residueTestOutcome | 5 |
| F-03 | **Low** | Per-lot traceability not surfaced in sales observation | 1 |
| F-04 | **Low** | lat.md claims traceability credit has no producer (stale doc) | 8 |
| F-05 | **Info (works)** | Lineage gates and report readers verified | 2, 3, 4, 5, 6, 7 |

---

## F-01 — Medium — Published counterfactual injects a synthetic traceability credit

- **Evidence:** `lifecycle-drivers-environmental.ts#verificationLens:561-576` sets `verification.traceabilityCreditCents` to 60,000/0; committed seed-3 artifact `deltaCents=60000`. No `recordChainAudit`, `traceabilityComplete` or residue draw is involved.
- **Stage:** 8
- **Fix:** Drive the lane from real chain-audit evidence and publish the seed-1 NAV/cash delta.

## F-02 — Medium — Prompt cites a stale path for residueTestOutcome

- **Evidence:** `residueTestOutcome` is in `engine/food-safety.ts:132`; the livestock sale handler calls `residueTestAcrossLots` (`registry-livestock-sales.ts:631`). No `residueTestOutcome` definition exists in `registry-livestock-sales.ts`.
- **Stage:** 5
- **Fix:** Update the citation; no code change required.

## F-03 — Low — Per-lot traceability not surfaced in sales observation

- **Evidence:** `observe.ts:1414` declares `traceable` on `SaleableLotObservation`, but the builder at `observe-views.ts:619-640` does not populate it.
- **Stage:** 1
- **Fix:** Populate `traceable` and `traceabilityLotId` from `food-safety.ts#traceabilityComplete`.

## F-04 — Low — lat.md claims traceability credit has no producer (stale doc)

- **Evidence:** `lat.md/scoring.md` says the verification bucket has no producer; `engine/verification.ts:735` writes `traceabilityCreditCents` from `cleanAuditCreditCents`, and scoring neutralizes it after `creditSettlementYearIndex` (`scoring.ts:466-475`).
- **Stage:** 8
- **Fix:** Update the doc to name the real producer and settlement gate.

## F-05 — Info (works) — Lineage gates and report readers verified

- **Evidence:** `recordChainAudit:115`, `chainAuditReport:37`, `traceabilityComplete:310`, `residueTestAcrossLots:254` with 20% untraceable foreign-matter risk, `neighbourSaleBlock:334`, enabling tools at `registry-livestock-sales.ts:604` and `food-safety.ts:461`.
- **Stage:** 2, 3, 4, 5, 6, 7
- **Fix:** No change.


## Verified working (no fix required)

`recordChainAudit`, `chainAuditReport` and `traceabilityComplete` are live. Chain completeness blocks residue-tested sales and neighbour sales; lineage changes the seeded residue outcome; failed tests post fines and dock buyer standing. Enabling tools are published for remediation. Caller-supplied prices remain rejected by the sale handlers.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No live model was used; runtime evidence came from a byte-identical local snapshot due to mount EIO. The seed-1 year is crop-only, so no traced/untraced cash comparison was observed; the committed lens delta is seed 3 and seam-injected.
