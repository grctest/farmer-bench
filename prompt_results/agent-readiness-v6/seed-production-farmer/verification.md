# Verification — seed-production farmer audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Designated `lat.md/*.md` (incl. `plan-prompts.md`, `marketing-channels.md`, `enterprise-economics.md`, `remediation-state.md`, `agent-readiness.md`) and root docs read (**source-verified** / **committed-artifact**). Source symbol reads: `specialty-contracts.ts#isApprovedSeedSku`, `#seedSkuGateMet`, `#IP_ISOLATION_REQUIRED_M` (268), `#REFUGE_REQUIRED_PCT` (375), `#SAVED_TRAIT_SEED_FINE_CENTS` (345), `#plantingBlocked` (348), `#postStewardshipFine` (604-630), `tools/registry-work-order-activation.ts:630-690`, `tools/registry-work-order-planting.ts:865-890`, `tools/registry/inputs.ts#relicense_seed` (496), `tools/registry/markets-specialty.ts:765-775`, `engine/input-market.ts#refugeOrderGate` (1178) — all **source-verified**. NAV/scoring scans for a seed bucket — **source-verified** (none).

## Not done

No `bun test`, check chain, CLI/scripted driver, fixed-seed probe (no authorization), or live provider. Runtime claims **not runtime-probed**; no runtime success asserted. No files outside the eight assigned folders modified.

## Evidence-class legend

**source-verified** = current `src/`/`lat.md/` read on 2026-11-28; **committed-artifact** = checked-in catalog/CHANGELOG; **runtime-probed** = unused; **historical** = prior report as lead only.

## Finding-status changes versus prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| SP-01 caller flags / fine idempotency | still open | source-verified |
| SP-02 no seed NAV bucket | still open | source-verified |
| SP-03 SKU gate no-programme bypass | still open | source-verified |

No previously reported finding was resolved in current source; there are no now-fixed items for this persona.

`lat check` not run: no `lat.md/` changes made by this audit.
