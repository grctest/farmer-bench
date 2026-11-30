# Findings and fixes — food-safety traceability farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### H-37-1 — High — `matchingWithdrawalActive` species-falls back when no lineage is passed (`food-safety

**Finding (source-verified).** `matchingWithdrawalActive` species-falls back when no lineage is passed (`food-safety.ts:86-94`); both live raw-sale callers omit `sourceHerdIds` (`livestock-sale-gate.ts:143-147`, `registry-livestock-sales.ts:620-624`), and `residueTestAcrossLots` applies the single scalar to every saleable lot (`:233-268`). One treated cow therefore raises residue risk on an unrelated clean lot. Applies to stage(s) 3, 5.

**Fix.** Thread each lot's persisted `sourceHerdIds` into a per-lot withdrawal predicate; when raw lineage is absent return a specific `TRACEABILITY_INCOMPLETE` block instead of same-species matching.

**Positive regression scenario (proposed).** A clean lot from an untreated herd passes while a different herd withdraws.

**Negative regression scenario (proposed).** A lot whose source herd is in withdrawal stays blocked even when another herd is clean.

### M-37-2 — Low — `processedProductResiduePossible` matches only the `processed_` prefix (`food-safety

**Finding (source-verified).** `processedProductResiduePossible` matches only the `processed_` prefix (`food-safety.ts:49-51`) and `finishedGoodSaleGate` returns null for non-prefixed ids (`value-added-processing.ts:428`). `gradedLotSaleGate` (`:334`) now covers graded lots and all minted goods use `processed_${kind}` (`:767`), so the residual is prefix-dependence, not an open evasion. Applies to stage(s) 4.

**Fix.** Key both gates on a persisted lineage flag/`processedFromLotId` rather than an id prefix; keep `gradedLotSaleGate` as the graded-lot authority.

**Positive regression scenario (proposed).** Any value-added batch inherits withdrawal and trace gates regardless of id spelling.

**Negative regression scenario (proposed).** A lot with no lineage cannot be renamed to evade the gate.

### E-37-1 — Economic — No fixed-seed persona run; the committed reference belongs to the scripted driver, not to this saleability strategy

**Finding (source-verified).** No fixed-seed persona run; the committed reference belongs to the scripted driver, not to this saleability strategy. Applies to stage(s) 7.

**Fix.** Authorize a fixed-seed 365-day persona probe recording seed, rulesetId, opening and horizon; reconcile fines, rejected sales, inventory removal and NAV.

**Positive regression scenario (proposed).** Clean saleability yields higher persona NAV than the blocked control.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-37-3 — multi-outlet finished-good parity — resolved (source-verified).** Closed by: engine/value-added-processing.ts#finishedGoodSaleGate (live at markets.ts:181, markets-specialty.ts:995, market-channels.ts:662) + #gradedLotSaleGate (market-channels.ts:639).
- **L-37-4 — buyer-test preview — resolved (source-verified).** Closed by: run_residue_test persists a replay-stable, once-charged screen.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/tools/registry/markets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
