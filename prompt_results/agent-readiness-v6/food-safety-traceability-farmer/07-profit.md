# Stage 7 - Profit

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed, so this stage separates what the source proves from what only a
run could show.

## Stage verdict

| Dimension | Result |
| --- | --- |
| Technical support | **Partially functional** - settlements are double-entry, once-keyed where they must be, and NAV reads the same ledger; but residue failures leave unsaleable inventory on the books, and the audit-credit NAV bucket has no reachable producer. |
| Economic viability | **Not verifiable** - no fixed-seed 365-day run of this persona exists. |

## Evidence matrix

| Gate | Surface | Handler / engine | Persisted state | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Settled | livestock product sale | `sellLivestockProduct` | inventory quantity/value reduced | revenue to `cash` or `receivables`; balanced | `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` | source-verified | Pass |
| Settled | live-animal sale | `sellLivestock` | head/value removed | revenue net of commission; balanced | `registry-livestock.ts#sellLivestock` | source-verified | Pass |
| Settled | processor pickup | `send_to_processing`, `settleDueProcessing` | scheduled `processing` item | receivable recognised, then cash on due day; item removed once | `src/farmbench/engine/market-system.ts#settleDueProcessing` | source-verified | Pass |
| Settled | finished-good sale | `sellFinishedGoodLot` | finished lot removed | register price to cash | `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` | source-verified | Pass |
| Settled | residue fine | once per `product:lot:year` | `residueFinePosted` marker | `fines` debit / `cash` credit | `registry-livestock-sales.ts#residueFineOnceKey` | source-verified | Pass (when cash covers it) |
| Effective | NAV includes the traceability bucket | `environmentalQualityBreakdown` reads `verification.traceabilityCreditCents` and zeroes it once settled | `creditSettlementYearIndex` | signed NAV bucket | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | source-verified | **Fail in practice**: producer unreachable (FS-37-02) |
| Effective | NAV includes the residue bucket | pass +100c, fail -500c, cap 10,000c | `residueTestResult` | signed NAV bucket | `environmentalQualityBreakdown` | source-verified | Pass as designed, but small |
| Effective | unsaleable lot still valued | `collectRawSums` adds `lot.valueCents` for every inventory row | residue-failed lot remains | holding and forced bases both keep the book value (forced applies the 0.85 inventory haircut) | `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified | **Fail**: a permanently unsaleable lot is still an asset |
| Effective | rejected sale does not move cash | rejection returns before ledger posting (except the fine and standing) | - | no revenue | sale handlers | source-verified | Pass |
| Durable | next-tick survival | invariants re-check the log, verification, residue results, herd quarantine | - | - | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable | second cycle | batch and notice high-water marks retained; once keys per lot/year; no second posting of the same fine | - | - | `postOnceKeyedLedgerEntry` | source-verified | Pass by construction |
| Economical | persona profitability | - | - | - | - | **not re-probed** | Not verifiable |

## Reconciliation an authorized run would perform

For a clean cycle and a deliberately blocked cycle, an authorized probe would reconcile:

1. cash delta = posted revenues - posted fees - posted fines - posted labour;
2. inventory delta = lots removed at book value (and lots stuck after a failure);
3. receivables delta = processor payouts booked minus settled;
4. NAV delta = cash + inventory + receivables + environmental-quality buckets;
5. profit = terminal NAV - opening NAV with the same component rules.

Source arithmetic that is decisive now:

- one failed buyer test fines **30,000c** ($300) and docks buyer standing 10, but only if cash
  covers the fine;
- one lab screen costs **1,500c** and permanently stamps the lot;
- the clean-audit credit is **5,000c** ($50) and can never post;
- a failed lot's book value stays in inventory NAV indefinitely while it is blocked at every
  outlet, so the score overstates realisable value in both bases.

## Committed economic anchors (dated, not persona evidence)

`docs/reference/scripted-year-baseline.json` records the scripted crop/layer driver on seeds 1-3,
365 days, with all three seeds unprofitable (about -23.0M, -27.5M and -16.6M cents). The same artifact
contains a `26-traceability-chain-audit-farmer` lens with a +60,000c NAV delta on seed 3. That lens is
a direct-value proxy that stamps `verification.traceabilityCreditCents` (60,000) against 0; it does
not prove that the live chain-audit producer can reach the bucket. Neither the unprofitability nor
the lens delta establishes this persona's viability or failure.

## Bottom line

The persona's technical gates mostly exist, but three of its advertised edges - honey sale, chain-audit
credit, and recovery from a residue failure - do not currently reach a settled outcome. Whether the
remaining working loop (dairy/egg/meat product sales plus value-added processing) is profitable over a
365-day season is not established by this source-only audit.
