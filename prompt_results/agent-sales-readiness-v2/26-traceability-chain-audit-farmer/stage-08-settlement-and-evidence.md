# Stage 8: Settlement and evidence

**Auditor question.** Does a fixed-seed 365-day year show lineage value landing in cash/receivables/NAV/buyer standing?

## Design claim

The persona needs a seeded traceability season.

## Source-verified evidence

Seed-1 scripted year is crop-only. The lens counterfactual `26-traceability-chain-audit-farmer` is built by `verificationLens` (`lifecycle-drivers-environmental.ts:1203`) which injects `extendedSystems.verification.traceabilityCreditCents = 60000` vs `0` directly into state; `engine/scoring.ts#environmentalQualityBreakdown:460-520` reads that bucket with a forced-liquidation haircut. **Documentation drift:** `lat.md/scoring.md` says this bucket has no producer, but `engine/verification.ts#recordVerificationCheck:735` writes it from `cleanAuditCreditCents` and settles cash on a clean audit.

## Runtime / artifact evidence

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases. Artifact: lens counterfactual seed **3**, metric `nav`, `deltaCents=60000`, `pass=true` — synthetic seam injection, not `recordChainAudit`.

## Verdict

**PARTIAL — real gates and a real credit producer exist, but the published counterfactual bypasses both.**

## Fix

Replace the injected-credit lane with a chain-audit/residue counterfactual and correct the stale `lat.md/scoring.md` producer claim.

