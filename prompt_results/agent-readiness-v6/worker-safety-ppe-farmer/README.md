# Worker-safety and PPE farmer - FarmBench agentic readiness audit

Prompt: `prompts/scenario-prompts/46-worker-safety-ppe-farmer.md` (v6 contract).
Opening scenario: default starting farm, ruleset `realism_v1`, fixed seed (e.g. `--seed 1`), 365-day / 1,460-tick horizon. No runtime run was executed; runtime behavior is **not re-probed** (probe not authorized).

## Overall verdict

**Partially functional.**

- Technical support: certification, PPE, heat/strain, bin entry and employment filings are registered and wired to engine mutations, but the provider schema hides three `set_worker_schedule` arguments and the safety status omits injuries and workers-comp claims.
- Economic viability: **not established**. Injury-risk reduction is real (PPE factor feeds the Night roll), but no fixed-seed protected-vs-unprotected lane exists.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Certification | [stage-2-certification.md](stage-2-certification.md) | Fully functional |
| 3 PPE | [stage-3-ppe.md](stage-3-ppe.md) | Fully functional |
| 4 Heat and ergonomics | [stage-4-heat-ergonomics.md](stage-4-heat-ergonomics.md) | Partially functional |
| 5 Bin entry | [stage-5-bin-entry.md](stage-5-bin-entry.md) | Fully functional |
| 6 Employment | [stage-6-employment.md](stage-6-employment.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Reproducibility: [verification.md](verification.md).

## Evidence labels

**source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. This folder contains no runtime-probed claims.
