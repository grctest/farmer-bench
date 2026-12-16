# Stage 4 — Re-buy pivot

Question: re-buy livestock and machines so array lengths are reused and new ids are minted.

## What works

- `src/farmbench/core/ids.ts#nextFieldId` and `#nextMachineId` allocate above every live id and every persisted reference (parcels, leases, work orders, term loans, scheduled items, program markers, auctions), including ids embedded in larger strings (`highestEmbeddedSequence`), so a sell/re-buy pivot cannot recycle a machine or field suffix that is still referenced (source-verified, lines 178–268).
- `nextSequenceNumber`, `uniquePrefixedId` and `nextSequenceAfter` (with a persisted high-water mark) do the same for other families.

## What is broken or missing

- Other families still mint from array length: `SCHED-<n>` (`tools/registry/markets.ts` line 400; similar in `registry-livestock-depth.ts` line 837, `registry-livestock-sales.ts` line 2336, `programs.ts` lines 691/1049), `IMG-…-<orders.length+1>` (`imagery.ts` line 200), `SP-<spills.length+1>` (`operations.ts` line 299, `work-order-planning.ts` line 99), `AM-…-<records.length+1>` (`soil-amendments.ts` lines 310/465), `VAL-…-<lines.length+1>` (`value-added-processing.ts` line 758), `POST-…-<lines.length+1` (`postharvest.ts` line 385), `CERT-…-<applications.length+1>` (`certification.ts` line 154), `VIOL-…-<violations.length+1>` (`compliance.ts` line 1078), `PASTURE-…-<inventory.length+1>` (`field-work.ts` line 1653), and others (F1).
- The clearest recyclable case is `SCHED-<n>`: scheduled items are removed on settlement, and the mint has no high-water scan.

## Evidence

- Source-verified: `ids.ts` lines 178–268; the listed mint sites; `coop-system.ts` scheduled removals.
