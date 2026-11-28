# Findings and fixes — 26-traceability-chain-audit-farmer

Severity-ranked findings for the lens: Lot lineage and custody records should reduce sale risk and rejection.

Every cited symbol was opened in the current tree during this re-run and its live-caller chain traced, except where the evidence label says otherwise.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Verdict

**MOSTLY WORKS** — Lineage is a real sale gate and residue coupling is live. The per-lot observation gap is now fixed; what remains are a synthetic NAV-credit counterfactual, a stale prompt citation, and a stale lat.md producer claim.

## Summary table

| ID | Severity | Status | Finding | Stage | Evidence |
|---|---|---|---|---|---|
| F-01 | Medium | OPEN | Published counterfactual injects a synthetic traceability credit | 8 | committed-artifact + source-verified |
| F-02 | Medium | OPEN (prompt citation) | Prompt cites a stale path for `residueTestOutcome` | 5 | source-verified |
| F-03 | Low | FIXED SINCE PRIOR AUDIT | Per-lot traceability not surfaced in sales observation | 1 | source-verified |
| F-04 | Low | OPEN (documentation) | lat.md claims the traceability credit has no producer (stale doc) | 8 | source-verified |
| F-05 | Info (works) | WORKS | Lineage gates and report readers verified | 2,3,4,5,6,7 | source-verified |

---

### F-01 — Medium — Published counterfactual injects a synthetic traceability credit

- **Status:** OPEN
- **Evidence label:** committed-artifact + source-verified
- **Stages:** 8
- **Observation:** `lifecycle-drivers-environmental.ts#verificationLens:1202-1209` sets `verification.traceabilityCreditCents` to 60000/0. Committed artifact lens 26: seed 3, metric nav, deltaCents 60000, `pass:true`. No `recordChainAudit`/`traceabilityComplete` draw is involved.
- **Fix:** Drive the lane from real chain-audit evidence and publish the seed-1 NAV/cash delta.

### F-02 — Medium — Prompt cites a stale path for `residueTestOutcome`

- **Status:** OPEN (prompt citation)
- **Evidence label:** source-verified
- **Stages:** 5
- **Observation:** `residueTestOutcome` is defined in `engine/food-safety.ts:132` with live callers at `:254`, `:476` and `tools/registry/food-safety-residue-lab.ts:128`. The prompt's `tools/livestock/registry-livestock-sales.ts#residueTestOutcome` path does not define it; that handler calls `residueTestAcrossLots`.
- **Fix:** Correct the citation; no source change required.

### F-03 — Low — Per-lot traceability not surfaced in sales observation

- **Status:** FIXED SINCE PRIOR AUDIT
- **Evidence label:** source-verified
- **Stages:** 1
- **Observation:** `observe-views.ts:678-679` now sets `traceable: traceabilityComplete(lot)` and `provenanceLotId: traceabilityLotId(lot)` on `saleableLots`; chain records are surfaced at `:960`. Removed from open findings.
- **Fix:** None; retain regression coverage.

### F-04 — Low — lat.md claims the traceability credit has no producer (stale doc)

- **Status:** OPEN (documentation)
- **Evidence label:** source-verified
- **Stages:** 8
- **Observation:** `lat.md/scoring.md:27` still states the traceability seam has 'no producer yet', while `engine/verification.ts:737-741` writes `traceabilityCreditCents` from `cleanAuditCreditCents` and `scoring.ts:466-470,510` consumes it. This audit did not modify lat.md.
- **Fix:** Update `lat.md/scoring.md` to name the real producer and settlement gate.

### F-05 — Info (works) — Lineage gates and report readers verified

- **Status:** WORKS
- **Evidence label:** source-verified
- **Stages:** 2,3,4,5,6,7
- **Observation:** `recordChainAudit:115`, `chainAuditReport:37`, `traceabilityComplete:310`, `residueTestAcrossLots:254` (20% untraceable foreign-matter risk) and `neighbourSaleBlock:334` are live with enabling tools; Caller-supplied prices are rejected at the sale handlers (`PRODUCT_PRICE_ARGS` / explicit `INVALID_SALE` branches), so the engine-derived quote is authoritative.
- **Fix:** No change.

## Now-fixed / resolved since the prior audit

- **Per-lot traceability observation fixed (former F-03):** `observe-views.ts:678-679` now populates `traceable` and `provenanceLotId` from the food-safety helpers, and chain records are surfaced at `:960`. This finding is removed from the open list.

## Probe method and limits (re-run)

**Runtime probe: not re-executed.** The prior audit ran the CLI from a byte-identical snapshot at `/tmp/opencode/runroot` because the workspace mount returned `EIO`; in this re-run `bun` is not installed (`bun: command not found`) and no snapshot exists. All mechanic-level claims below are therefore **source-verified** against the current tree, and all published lens deltas are **committed-artifact** reads of `docs/reference/scripted-year-baseline.json`. Where the prior probe's numbers agree with the committed artifact (seed-1 `profitCents=-20,105,289`, `navCents=15,075,711`, three unprofitable seeds), they are reported as corroborated artifact values, not as fresh runtime evidence.

**Committed artifact read this run:** `lensCounterfactuals` holds 120 entries; the eight persona lenses for prompts 21–28 remain on seed 3 with the same synthetic seams and `pass:true` as before. `mechanicScenarios` was inspected for the persona-named scenarios (see findings).

**Blocker:** no fresh dispatcher observation of animal-product, certification-failure, IP, traceability, reputation-default or NAV-liquidation sales was possible; those mechanics are verified by source call chains only.

## Verification boundary

Findings marked WORKS were re-traced to live callers in current `src/` on this run. Open findings were re-confirmed against current source or the committed artifact; none was carried forward purely on the basis of the prior document. Findings removed from the open list are recorded above with the current-source line that resolved them.
