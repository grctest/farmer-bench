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
