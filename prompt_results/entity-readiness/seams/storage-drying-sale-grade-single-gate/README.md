# Storage → drying → sale-grade single gate seam audit

- Prompt: `prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`
- Re-run: source-first audit of the CURRENT codebase; any earlier report in this folder was treated as a historical lead only.
- Evidence frame (recorded, **not executed**): fixed seed **1**, `standard` ruleset, default opening scenario, **365-day horizon** (4 phases/day, 1,460 ticks). No seed's published profitability is used to prove this seam.
- Method: source-only static audit. **No `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe.** Runtime behavior was **not re-probed**; the optional dispatcher probe was not authorized.
- Claim labels: **source-verified** for all current statements; **historical** only for the prior-audit caveats that were re-checked; no **runtime-probed** or **committed-artifact** claim is made.

## Overall verdict

**Partially functional**

- **Technical support:** four of five seam stages hold in current source. The single-grade / hold-gate property fails at one live outlet (`settle_specialty_contract`), so a wet, chilled, heating-contagion or held lot can be relabelled there even though every other outlet reads the shared persisted gate.
- **Economic result:** **not established** — no fixed-seed run was executed; the defect and the channel-dependent drying-fee credit are source-derived, not runtime-probed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Bin truth | Fully functional | [stage-1-bin-truth.md](stage-1-bin-truth.md) |
| 2 | Storage decay | Fully functional | [stage-2-storage-decay.md](stage-2-storage-decay.md) |
| 3 | Drying authority | Fully functional | [stage-3-drying-authority.md](stage-3-drying-authority.md) |
| 4 | Single grade gate | Partially functional | [stage-4-single-grade-gate.md](stage-4-single-grade-gate.md) |
| 5 | Settlement | Partially functional | [stage-5-settlement.md](stage-5-settlement.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
