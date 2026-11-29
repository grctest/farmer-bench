# Stage 12 — Failure modes and recovery (Potato planter (4-row))

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** all guards above (rejection paths) — schema guard-specific codes: BELOW_STONE_CEILING / LIME_SPREADER_REQUIRED / CROP_SCOPE_MISMATCH / HOE_* / DUPLICATE_* / LEAD_TIME_EXCEEDS_HORIZON / STALE_ADVICE
- **Registration & availability predicate:** each guard lives at its handler/activation; no caller-forged economics
- **Handler:** dispatcher validation + handler refusals
- **Engine mutation:** non-destructive refusals return unchanged state with `enablingTool`
- **Scheduler / Night caller:** queued orders keep an actionable activation path
- **Persisted state & invariants:** `assertStateInvariants` holds on every refusal (`dispatcher.ts:1579`)
- **Observation / alert:** observations disclose the next enabling tool
- **Ledger / NAV settlement:** no cash mint on any failure/retry path
- **Exact source symbols:** `dispatcher.ts#invokeTool`, `tools/tool-codes.ts`, `engine/state/invariants.ts#assertStateInvariants`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

No open finding is attributed to this stage on this re-run.

## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
