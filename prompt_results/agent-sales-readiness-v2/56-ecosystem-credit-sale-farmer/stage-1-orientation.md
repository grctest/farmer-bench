# Stage 1: Orientation — The ecosystem-credit-sale farmer

**Stage verdict: advisory-seam.** Records are listed with a real catalog quote, but the sales observation hard-codes payment terms and evidence count to zero.

## Intent from the design docs
`lat.md/marketing-channels.md#Ecosystem markets` describes how credits are listed and sold; `lat.md/environmental-systems.md` describes the practices that generate credits; `lat.md/scoring.md#Optional NAV buckets and settlement posting` describes the quote and NAV treatment.

## What the current source actually does
- **runtime-probed:** after `file_log_entry`, `enroll_ecosystem_market` and `verify_ecosystem_credits`, the record holds `creditsIssued:0.35` and `settlementQuoteCents:630`, but `get_observation.sales.ecosystem.records[0]` reports `settlementQuoteCents:0` and `evidenceLogged:0`.
- **source-verified:** `src/farmbench/engine/observe.ts:1579-1590` declares the real fields; `src/farmbench/engine/observe-views.ts:1081-1082` writes literal zeros; `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits` produces the 630c quote from catalog price 1,800c/tCO2e.
- **runtime-probed:** `get_ecosystem_markets` publishes `totalNavCents` and `totalPendingClawbackCents`, so the domain read is live even though the observation slice is not.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56b.ts`
- Seed: `1`
- Observed ledger delta: cash -350 registry fee at enroll; observation quote/evidence 0 vs record 630
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts:1063-1073`, `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
