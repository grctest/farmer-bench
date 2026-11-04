# Changelog

## Unreleased

### Changed
- Resolve phase ticks with the completed phase and run seed; distribute day-level precipitation, ET0, and GDD across the four phase ticks. Refresh the deterministic no-op run hashes for the corrected simulation behavior.
- Expose work-order activation through registered tools, validate machine/operator bindings, and normalize M/A/E/N phase codes to the public clock phases.
- Finalize SQLite statements explicitly so closing a run store releases database files on Windows.
- Use completed-tick clocks for system cadence and ledger timestamps; add catalog-driven event records, durations, and drought, frost, breakdown, and market-spike effects.
- Count apiary colonies as assets in opening net worth.
- Version the RNG to use canonical BLAKE2b-8 output and stable year/entity coordinates for event, market, and machinery draws; preserve weather's seed/day path.
