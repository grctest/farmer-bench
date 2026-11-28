# Output-feeds enterprise farmer — audit index

**Verdict: PASS WITH MINOR GAPS.** The headline suspected seam — double-mint from one
source lineage — is **now fixed**: the duplicate guard is unconditional and a seed-1
engine probe returned `DUPLICATE_BATCH` on a second pass. Processing lineage is also now
published in `Observation`. Two minor gaps remain: over-consumption throws a `RangeError`
rather than a typed tool code, and field-to-energy is framed as output consumption when
it is actually a field conversion.

Scope: mint-once/consume-once/settled flow across value-added processing, specialty
post-harvest and diversified sinks. Home life, breeding and marketing channels out of scope.

Evidence labels: **source-verified** = file/symbol and live-caller chain traced in current `src/`; **runtime-probed** = fixed-seed `--seed 1` probe run for this audit; **committed-artifact** = committed design doc stating intent.

## Stage documents
| Stage | File | Status |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Works (lineage now exposed) |
| 2 Value-added processing | `02-value-added-processing.md` | Works (double-mint fixed) |
| 3 Specialty post-harvest | `03-specialty-post-harvest.md` | Works |
| 4 Diversified sinks | `04-diversified-sinks.md` | Works (framing caveat) |
| 5 Inventory consumption | `05-inventory-consumption.md` | Partial (throws) |
| 6 No-double-mint | `06-no-double-mint.md` | Works |
| 7 Zero-quantity residue | `07-zero-quantity-residue.md` | Works |
| 8 Evidence and settlement | `08-evidence-and-settlement.md` | Works |

Ranked findings and exact fixes: `findings-and-fixes.md`.
