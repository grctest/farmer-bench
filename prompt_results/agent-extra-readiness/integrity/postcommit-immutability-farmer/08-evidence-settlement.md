# 08 — Evidence and settlement

Does a fixed-seed 365-day year show committed rows immutable, or is post-commit mutation silently accepted or only logged?

**Verdict:** Committed rows are immutable and tamper-evident at the store boundary for the fixed-seed probe; mutation is rejected or blocked, never merely logged. Post-commit edits are **not** silently accepted through the public surface — there is no public rewrite path — except for the latent watermark gap described in `05-mutation-probe.md` (F1). A full live 365-day dispatcher year was not executed in this environment; year-scale evidence is limited to the committed seed-1 reference hash and source verification.

## What was run (`runtime-probed`, `--seed 1`)

`probes/probe-postcommit.seed1.ts`:
- 3 interactive `end_phase` commits (day 1 morning → day 2 morning), 1 armed catalog event, 19 ledger postings, 5 snapshots, 1 event row.
- Orientation, commit, parsing, mutation, tamper and replay stages all passed as described in stages 1–7.

Commitment properties observed:
- Every posting/event is inserted once (`ledgerRows == ledgerPostingsAfter`, `eventRows == eventsAfter`).
- Re-committing the identical state appends nothing (dedup + watermark).
- Re-committing a colliding `posting_id` with changed content throws.
- SQL tampering fails reads with `STATE_HASH_MISMATCH` / `ROW_HASH_MISMATCH` (hard error, not a log).
- Read-only reload reproduces the committed rows and hashes exactly.

## Year-scale evidence (committed reference artifact)

- `realism/bench/bench.json` (full-year seed 1, 1,460 ticks = 365 days × 4 phases) pins `fullYear.finalStateHash = a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8` and `finalStateHash`. This is the committed seed-1 terminal identity for a full simulated year, and `realism/baseline/2026-12-01/baseline.perf.json` records the same hash. It confirms determinism of the year-long state identity, though it does not itself exercise per-phase dispatcher commits.
- `src/farmbench/core/calendar.ts` pins `DAYS_PER_CROP_YEAR = 365` and `TICKS_PER_CROP_YEAR = 1460`, matching the artifact.

## Limit recorded

The instruction for this audit allows shorter fixed-seed probes plus source verification and committed reference artifacts because a live 365-day dispatcher year is impractical here (the seed-1 probe took ~5–10 s per simulated day; a full year would be tens of minutes to hours). The conclusion for the year scale therefore rests on: (a) the seed-1 committed rows being immutable/tamper-evident in the probe, (b) the same code path (`persistLedgerAndEvents`/`writeSnapshotImpl`/`parseSnapshotRow`) running for every phase of the year, and (c) the committed seed-1 full-year state hash.

## Settlement / economics

Not the focus of this lens; no settlement change was observed, and immutability does not alter NAV. The one integrity-related economic risk is the watermark gap (F1): if a future code path amended an already-committed posting in memory, the snapshot and the normalized ledger could diverge and a score/audit could rely on the altered snapshot. Fixing F1 closes that path.

## Fixes

See `findings-and-fixes.md` (F1–F5). The highest-value fixes for this lens are the watermark consistency check (F1) and an agent-visible integrity/ledger read (F2).
