# Stages 1–2: orientation and raw buckets

## Stage 1 — Orientation

**Verdict: functional.**

`buildObservation` surfaces NAV-adjacent read-outs through the observability views (`src/farmbench/engine/observe-views.ts`, e.g. land-enterprise audit note at `src/farmbench/tools/registry/observability.ts:1391`) and the `get_*` status tools. The dual-basis breakdown itself is carried on score records (`FarmScoreBreakdown.openingBases`/`terminalBases`, `scoring.ts:872-892`) and reconciled by `reconcileNavBreakdown`/`assertNavBreakdownReconciles` (`:1159-1188`). An agent can read both bases and the audit buckets rather than a single opaque number.

## Stage 2 — Raw buckets (`collectRawSums`)

**Verdict: functional.**

`collectRawSums` (`src/farmbench/engine/scoring.ts:560-666`) sums buckets that correspond to real owned assets/liabilities:

| Bucket | Source |
|---|---|
| inventory | `lot.valueCents` + herd `feedReserveValueCents` (`:565-573`) |
| machinery | `machine.resaleValueCents` (`:574-577`) |
| structures | `structureNavBasisCents` + infrastructure + manure facilities (`:582-590`) |
| livestock | `herd.valueCents` (`:591-594`) |
| apiary / land / receivables / prepaid / coop | state reducers (`:599-607`) |
| growing/perennial | `pricers.cropValues` (`:603`) |
| automation/sensors/waterRights/margin | capital helpers (`:608-611`) |
| ecosystemCredits | verified records net of fee (`:612-614`) |
| debt / obligations | loans, `debtCents`, obligations + compliance liability (`:618-625`) |

Buckets map to assets the agent owns. Potential double-count seams (`inventory` vs herd feed reserve; `debt` vs mortgage inside `obligations`) are not resolved by source alone and are recorded in verification as unverified.
