# Stage 4 — Separate postings

Intent: owner-hour conflict and balanced labour posting must settle separately from the revenue (`lat.md/finance#Ledger`, `lat.md/enterprise-economics#Ancillary income`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `postLedgerEntry` calls (`engine/diversified-enterprises.ts:499-524`), `ownerHourConflict` (`engine/ancillary-income.ts:88-95`; callers `tools/registry/finance.ts:2099`, `engine/custom-job-market.ts:381`), `bookedOwnerHours` cap (`diversified-enterprises.ts:459-470`), `directLabourCostCents` (`engine/direct-channels.ts:129-144`), `accountBalanceCents` (`:548`).

- Two distinct balanced ledger entries: revenue debits `cash` and credits `other_income` (`:499-511`); labour debits `custom_work` and credits `cash` (`:512-524`). Net cash is recomputed from the ledger (`:546-549`). Standing moves through `adjustNeighbourStanding` (`:525-530`), separate from both.
- Labour cost is `offering.labourMinutesPerHead × heads × DIRECT_LABOUR_CENTS_PER_HOUR / 60` (`:493-495`); insufficent cash returns `INSUFFICIENT_FUNDS` before any posting (`:496-498`).
- `ownerHourConflict` is **not** called here. The agritourism path enforces its own `bookedOwnerHours + ownerHours <= MAX_AGRITOURISM_OWNER_HOURS_PER_DAY (8)` (`:459-470`). The prompt-cited helper is live only for off-farm income and custom jobs (F-01, Low/advisory on this lens).

**Verdict:** `works` — separate balanced revenue and labour postings; cited owner-hour helper is advisory on this lens.

**Findings:** F-01.
