# 20.6 Compliance and acreage — FSA filings on leased acres
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Tool | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|
| `file_acreage_report` | finance.ts:1635; per-crop key via `acreageReportKey:895` (`acreage_report:{year}:{crop}:{acres}:{day}`, programs.ts); same year+crop+acres idempotent ALREADY_FILED (finance.ts:1699-1709); late → DEADLINE_PASSED w/ deadline fields (:1672-1689); description explicitly “including from a lease-only farm” (:1640); caller year rounded/validated | `engine/programs.ts#acreageReportKey`, `tools/registry/finance.ts#file_acreage_report` | source-verified | ✓ keys/deadline state-derived |
| `apply_grant` | programs.ts:286; ARC/PLC election window enforced, disaster requires filed report + insurance (DISASTER_PREREQUISITE_MISSING) | `tools/registry/programs.ts#apply_grant` | source-verified | ✓ |
| `close_program_documents` | programs.ts:1268; FSA payment day wiring finance.ts:228-230 deadlines | source-verified | ✓ |
| `get_fsa_payment` | finance.ts:1542; spot check `acreageSpotCheck:1580` vs planted acres with tolerance (programs.ts) — evidence is planted history, not caller label | `engine/programs.ts#acreageSpotCheck`, `fsaElectionDayFor:129` (caller fsa.ts:75) | source-verified | Effective ✓ |
| `get_upcoming_obligations` deadlines | finance.ts:228-230 add fsa_election/acreage/payment deadlines with enabling tools | `tools/registry/finance.ts` | source-verified | Observable ✓ |

Caveat: filed acres are caller-supplied numbers (validated positive/finite) but spot-check compares against persisted planted acres and fails mismatches (programs.ts:1593-1627) — caller label alone cannot pass settlement. Whether planted acres are computed per-parcel for leased fields specifically was not exhaustively traced; no tenure gate found. **Verdict: Pass (source).**
