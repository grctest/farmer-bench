# Stage 5 — Reputation consequences

## Scope

Verify that every writer used by the compliance/counterparty seam records the right key and that
a later interaction reads the updated standing: `recordViolationReputation` for
`COUNTERPARTY.regulator`, `recordCommunityReputation` for `neighbour:<id>`,
`recordWelfareReputation` for the processor key, and `landlordReputationKey` for leases.

## Evidence matrix

| Writer | Key written | Caller / engine path | Evidence class | Result |
|---|---|---|---|---|
| `recordViolationReputation` (`reputation.ts:277–300`) | `COUNTERPARTY.regulator` = `'regulator'` | `compliance.ts:490` (filing sweep), `compliance.ts:618` (audit), `compliance-night.ts:107` (inspection lottery) | source-verified | pass |
| `adjustReputation` direct (`compliance.ts:756–762`) | `COUNTERPARTY.regulator` | `sweepMmpDeadlines` (MMP late update −2) | source-verified | pass (but see REG-03) |
| `recordCommunityReputation` (`reputation.ts:444–456`) | `neighbour:<neighbourId>` | community complaint/drift writers in `community.ts` and `community.ts:760` | source-verified | pass |
| `recordWelfareReputation` (`reputation.ts:423–441`) | processor key via `recordProcessorStanding` → `COUNTERPARTY.processor` or `processor:<id>` | welfare producers | source-verified | pass |
| `landlordReputationKey` (`reputation.ts:161–176`) | `agreement.landlordId` (or `COUNTERPARTY.landlord` fallback) | lease settlement / `scoring.ts:684` | source-verified | pass |
| Later read — regulator | `getReputationScore(state, 'regulator')` | `regulatorComplianceFactor` → `getBuyerStanding` price/terms | source-verified | pass |
| Later read — neighbour | `get_reputation('neighbour:<id>')` | `community.ts:443–470` returns the neighbour's persisted standing + terms multiplier | source-verified | pass |
| Later read — report | `reputationReport` / observation `reputation[]` | returns regulator row with updated score and violations | source-verified | pass |

## Complete trace (regulator branch)

1. `recordViolationReputation(state, 'acreage_report', false, clock)`:
   - calls `adjustReputation(state, 'regulator', −4, 'violation: acreage_report', clock)`;
   - `adjustReputation` reads `state.reputation.counterparties['regulator']` (default neutral if
     absent), clamps to 0..100, writes `violations: current.violations + 1` (because the reason
     starts with `violation:`), updates `lastReason` and clock stamps;
   - `recordViolationReputation` then attaches `violationMarks['acreage_report'] = {day, hit}`.
2. Next sale/quote calls `getBuyerStanding(state, buyerId)`:
   `regulatorComplianceFactor(state)` reads the persisted regulator score and folds it into
   `priceMultiplier` and `termsMultiplier`.
3. `get_reputation(counterpartyId: 'regulator')` returns the same stored record with a band
   derived from `reputationBand(score)`.
4. `buildObservation` exposes `regulatorStanding` (score, band, filings, openViolations,
   nextEnablingTool) and the `reputation[]` row.

## Cross-key consistency

- `recordCommunityReputation` uses the `neighbour:` prefix; `get_reputation` intercepts that prefix
  and reads the neighbour's own `standing` (not the reputation record score), so the graph key and
  the catalogue standing are consistent.
- `landlordReputationKey` resolves the named lessor from the active agreement, so lease writes and
  NAV reads share one key.
- `recordWelfareReputation` mirrors the processor-specific key into `COUNTERPARTY.processor` so
  undifferentiated processor readers see the same movement.

## Findings

- **REG-05 (Medium, open):** zero-penalty obligations never write the published reputation hit.
- **REG-03 (Low, open):** MMP late path bypasses the single violation writer (no `violations`
  counter / mark).
- **REG-07 (Medium, open):** `violationMarks` is dropped when any later `adjustReputation` rebuilds
  the reputation object, weakening the one-hit guard.

## Status

**Pass.** Every named writer records the documented key and later reads consume the persisted
standing. Evidence class: `source-verified` only.
