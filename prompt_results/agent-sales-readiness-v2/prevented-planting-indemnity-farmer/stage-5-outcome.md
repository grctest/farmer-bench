# Stage 5 — Outcome — prevented-planting indemnity farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for profitability.**

A fixed-seed year must show exactly one real cash posting for a filed notice, and nothing for an unfiled or duplicate notice.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Scheduled item | `tools/registry/insurance.ts:552–591` | One `prevented_planting_payment` item with engine-derived `amountCents` | source-verified |
| Night settlement | `engine/insurance-engine.ts#settleDuePreventedPlanting` | :348–404 — filters due items, debits `cash`, credits `other_income`, removes item, emits `PREVENTED_PLANTING_PAID` | source-verified |
| Live caller | `engine/finance/lending-night.ts:112` | Calls the settlement helper in the Night lending pass | source-verified |
| Postings | `engine/ledger.ts#postLedgerEntry`, `engine/finance-system.ts:143` | Balanced entry; cash recomputed from `accountBalanceCents` | source-verified |
| Duplicate / unfiled | `tools/registry/insurance.ts:542–551`, `:504–510` | `ALREADY_FILED` / `ACREAGE_REPORT_MISSING` write no item | source-verified |
| Fixed-seed proof | `README.md:3`, `docs/reference/scripted-year-baseline.json` | Mixed crop-and-layer script unprofitable on seeds 1–3 | committed-artifact |

## Trace

- **Exposed / reachable:** the filing and settlement path is wired end-to-end through registered tools and Night callers.
- **Executed / effective:** source confirms one cash debit and one income credit per due item; the scheduled item is removed so a second Night cannot re-post.
- **Observable:** the settlement notice is persisted and the claim marker survives.
- **Settled / durable:** cash equals the recomputed ledger balance; no caller price enters the amount.
- **Repeatable:** duplicate and unfiled branches write nothing (fail safely).
- **Economic / runtime:** no dispatcher probe was run; a fixed-seed indemnity-only cash posting and persona profitability are **not established**. The published reference is a mixed-enterprise artifact and is unprofitable.

## What works
The once-only settlement rail is engine-owned, calendar-bound (`dueYearIndex`/`dueDay`) and balanced.

## What is broken or missing
Runtime evidence gap only: the audited claim cannot be promoted to "runtime-probed" without operator authorization for a fixed-seed dispatcher run.

## How to fix
With operator approval, run a minimal seed-1 dispatcher probe: enroll → file → advance to due day → assert exactly one `cash` debit and one `other_income` credit, then re-file and assert zero new postings. Record as runtime-probed evidence.
