# Stage 3 — Method choice (Partially functional)

Both public paths are priced and clear the clock, but vocabularies and completion records differ.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `husbandry_task task=dispose` accepts `renderer|compost` (`animal-care.ts:584-595`); `manage_predation action=dispose` accepts `render|compost|bury` (`predation.ts:98-108`) |
| Executed | Pass | source-verified | compost requires fresh bedding within 30 days (`animal-care.ts:623-642`); `chooseDisposalMethod` debits `DISPOSAL_METHODS[method].costCents` (`predation.ts:529-540`) |
| Effective | Pass | source-verified | both write a `dispose` care duty that clears the compounding clock (`care.ts#recordDisposalCareTask:583`, `predation.ts:542`) |
| Consistency | Fail | source-verified | `renderer` vs `render`, different codes (`COMPOST_COLD` vs `INSUFFICIENT_FUNDS`), different result payloads |

## Trace

`DISPOSAL_METHODS` in `engine/predation.ts:130` is the single economics table for `render|compost|bury`; the care path hard-codes 1500/5000 cents instead of importing it. Despite the vocabulary drift, completion now converges: both add a `dispose` task, and `pairedDisposalClear` pairs it to the death. DS-01 downgraded to Low.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Two vocabularies | source-verified | `animal-care.ts:589`; `predation.ts:101-105` |
| Shared clock-clearing duty | source-verified | `care.ts:583`; `predation.ts:542` |

Finding DS-01 (low). No runtime probe.
