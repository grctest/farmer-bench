# Stage 2: Explicit settlement

The `settle_ecosystem_credits` tool pays a verified record once and marks it.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | registered via `advancedSystemsToolEntries` (`tools/registry.ts:203`; `advanced-systems.ts:2575`) |
| Reachable | Yes | phase `*`, requires a verified record from the verify tool |
| Executed | source-verified (no probe) | handler `advanced-systems.ts:1796-1865` |
| Effective | Yes | posts `cash` debit / `other_income` credit (`1828-1844`), updates cash (`1849-1852`) |
| Observable | Yes | returns `paymentCents` and the settled record (`1864`) |
| Settled/durable | Yes | note persisted in `ecosystemMarkets.records` (`1845, 1854-1861`) |
| Repeatable/economical | Yes | second call returns `ALREADY_SETTLED` (`1807-1809`) |

## Trace

1. Tool lookup by `recordId` (`1798-1803`).
2. Status gate `record.status !== 'verified'` → `NOT_VERIFIED` (`1804-1806`).
3. Completion gate `note === 'credits settled'` → `ALREADY_SETTLED` (`1807-1809`).
4. Program lookup (`1810-1820`).
5. Payment `ecosystemCreditPaymentCents(program, creditsIssued)` (`1821-1824`), zero guard (`1825-1827`).
6. `postLedgerEntry` cash/other_income (`1828-1844`).
7. Record rewritten with the note (`1845`).

## What works

The guard is checked before any ledger write, the posting is a single balanced pair, and a replay is refused. This stage is fully functional.

## What is broken or missing

The tool does not stamp `settledYearIndex`/`settledDay` and leaves `status: 'verified'` (F-05-2), and it has no declared input schema (F-05-5). Neither breaks at-most-once today.

## Fix

Stamp the typed fields, export and reuse `ecosystemCreditsSettled`, and declare a schema requiring `recordId`.
