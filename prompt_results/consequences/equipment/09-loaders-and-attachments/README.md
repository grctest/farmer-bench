# Loaders and attachments consequence audit

Scope: `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks`, plus the construct-operation infrastructure they build.

Run identity: seed 42, `standard`, "standard diversified farm", 365 days (730 for infrastructure persistence), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Overall verdict: Partially functional

- Technical support: **Partially functional**. Attachment compatibility, overload wear uplift, tip hazard, operator safety gate and infrastructure inspect/repair are implemented (`src/farmbench/engine/application-constraints.ts:2021`, `:2063`, `:2081`; `engine/labor.ts:650`; `tools/registry/infrastructure.ts`). Full construct-defect and fire/spill chains were not traced.
- Economic result: **Not verifiable**. No run was executed.

## Evidence

- Catalog ids present: `skid_loader:412`, `skid_loader_bucket:441`, `skid_loader_blade:470`, `skid_loader_forks:499` (`src/farmbench/catalog/data/equipment.json`).
- `constructAttachmentGate` (`application-constraints.ts:2021`), `loaderOverloadWearUpliftPct` (`:2063`), `loaderTipHazardPct` (`:2081`), `loaderOperatorSafetyGate` (`engine/labor.ts:650`).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

Caveats: no tests/lint/typecheck/lat/provider; horizon nominal.
