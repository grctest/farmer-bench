# Stage 7: NAV visibility — The ecosystem-credit-sale farmer

**Stage verdict: works.** A scored `ecosystemCredits` NAV bucket exists and rebalances; the prompt premise of no scored bucket is stale.

## Intent from the design docs
`lat.md/scoring.md#Optional NAV buckets and settlement posting` describes the bucket and its reconciliation.

## What the current source actually does
- **runtime-probed:** after verification but before settlement, `get_nav_breakdown.components.ecosystemCredits = 280` (forced-sale haircut on the 630c quote) and `reconciliation.balanced:true`.
- **runtime-probed:** after manual settlement the bucket correctly drops to 0 because the 630c is already in cash — a double-count would be a defect, not this behavior.
- **source-verified:** `src/farmbench/engine/scoring.ts:150-165,676-698,721-722` values verified-unsettled records and excludes those noted `credits settled`; `src/farmbench/runner/results.ts` publishes the bucket.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56d.ts`
- Seed: `1`
- Observed ledger delta: NAV ecosystemCredits +280c pre-settlement; 0 post-settlement; cash +630
- Source symbols inspected: `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`, `src/farmbench/runner/results.ts`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
