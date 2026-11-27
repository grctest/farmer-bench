# Stage 7 — Profit (ration and FCR farmer)

**Stage verdict: Not verifiable.** Feed-to-gain mechanics are source-verified as live. Feed-conversion economics are not measured by scoring and were not runtime-probed.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does ration completeness change gain? | `herdDiscipline` `livestock-husbandry.ts:290` | source-verified | Yes |
| Are component lots debited and valued? | `registry-livestock.ts:588-660,751` | source-verified | Yes |
| Is FCR scored in NAV? | `scoring.ts#scoreFarmRun`; `livestock-ration.ts#gainPerKgFeed/#herdRationStatus` | source-verified | No dedicated FCR bucket |
| Is there an FCR counterfactual? | `lifecycle-drivers-environmental.ts:812` `herdLens('livestock-cold-winter-ration-farmer', 'herd feed reserve + health', HEALTHY, WEAK, ['full-ration','short-ration'])` | source-verified + committed-artifact | Only a feed-reserve/health proxy, not FCR |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically |

## Complete trace

Feed purchases, storage loss, treatment cost, weight/condition changes and mortality post through `postLedgerEntry` (`src/farmbench/engine/ledger.ts:141`) and `computeNav` (`src/farmbench/engine/scoring.ts:757`). No careful-versus-wasteful feed conversion control was run, and the published ration lens transforms herd feed reserve/health rather than ration scoring, so feed efficiency margin cannot be asserted.

## Findings raised in this stage

- **RF-02 (High, design):** missing FCR counterfactual; see findings-and-fixes.md.
