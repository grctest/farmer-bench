# Verification

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified

- `traceabilityComplete` definition and origin fields (`food-safety.ts:382-405`).
- Gate call sites: `registry-livestock-sales.ts:652-665`, `value-added-processing.ts:444`, `community.ts:398-411`, `food-safety.ts:328,826`, read-outs `observe-views.ts:867`, `quotes.ts:623`, `w3-read-tools.ts:455`.
- Residue coupling: `residueTestOutcome` (`food-safety.ts:198-267`), `traceable` input (`food-safety-residue-lab.ts:134`).
- Chain audit state: `recordChainAudit` (`chain-audit.ts:117-191`), `chainAuditReport`/`chainAuditTraceable` (`:41-98`); readers `community.ts:398`, `verification.ts:860`, `conduct.ts:351`; sole writer `value-added-processing.ts:834`.
- Tool-name search for `record_chain_audit` / `chain_audit` across `src/farmbench` (hits only as enabling-tool strings).

## Not verified

- Any fixed-seed 365-day run or `--seed 1` traced-vs-untraced comparison (harness/probe not authorized).
- Whether a real season can complete every lifecycle duty (would require a run).
- Honey neighbour sale reachability in practice (depends on all duties complete).

## Queries used

- `grep traceabilityComplete|traceabilityLotId|lotWithdrawalProbe` over `src/farmbench`.
- `grep recordChainAudit|chainAuditReport|chainAuditTraceable|record_chain_audit|get_chain_audit` over `src/farmbench`.
- `grep residueTestOutcome` over `src/farmbench`.
- `grep buyerChannelGate` (cross-check while auditing prompt 27).
- Direct reads: `chain-audit.ts`, `food-safety.ts` (190-439), `food-safety-residue-lab.ts`, `community.ts` (385-469), `value-added-processing.ts` (820-849), `registry-livestock-sales.ts` (640-709), `verification.ts` (848-882), `conduct.ts` (340-364), `lat.md/{compliance-trade,crops,enterprise-economics}.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | F-26-1..F-26-4 and all stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against the current tree (no harness, dispatcher probe, model provider or lat CLI run; runtime not re-probed; fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** F-26-2 (`community.ts:398-411`, `verification.ts:860`, `conduct.ts:351`, no crop/grain sale reader), F-26-3 (`food-safety.ts:382-405` and every `traceabilityComplete(` call site), F-26-4 (`food-safety.ts:198-267`, `food-safety-residue-lab.ts:128-135`), plus `residueTestOutcome` risk constants (`:189-192,219-258`).
- **Invalidated:** F-26-1 - `record_chain_audit` is registered (`foundation.ts:198-205`) and dispatched (`:1110-1182`), and `get_chain_audit` (`:168,1107-1108`) exposes `chainAuditReport`. The prior "no tool definition anywhere" grep no longer holds.
- **Could not be verified:** a fixed-seed traced-vs-untraced residue comparison, a real season completing every lifecycle duty, and honey-sale reachability (all need a runtime probe).
- **Queries used:** `record_chain_audit|get_chain_audit|chain_audit` over `src/farmbench/tools`; `recordChainAudit|chainAuditReport|chainAuditTraceable` over `src/farmbench/engine`; `traceabilityComplete\(` over `src/farmbench`; `programmeId:` and `refugeAcres` cross-checks; reads of `chain-audit.ts`, `lifecycle-chains.ts`, `foundation.ts` (185-214, 1095-1217), `food-safety.ts` (185-449), `community.ts` (385-464), `food-safety-residue-lab.ts` (100-149), `value-added-processing.ts` (444, 834), `verification.ts` (860), `lat.md/{compliance-trade,crops,enterprise-economics}.md`.
- **Evidence-class summary:** all original findings and NEW-01..NEW-03 are source-verified; the F-26-1 invalidation is source-verified. No committed-artifact, runtime-probed or historical claims were added.
