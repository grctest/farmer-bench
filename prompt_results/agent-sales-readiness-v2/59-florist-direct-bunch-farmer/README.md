# 59 - The florist-direct-bunch farmer

Audit of the standing-priced florist direct channel: accepted grades, bunch capacity, bunching labour and caller-price rejection.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed for this report; every claim is source-verified, with `--seed 1` as the probe convention and "no runtime ledger delta measured" stated where a probe would normally appear.

## Verdict

Works: `sell_direct` is reachable, resolves the channel's bunch unit, rejects off-grade and wrong-unit lots, enforces daily bunch capacity, prices from the catalog headline premium scaled by persisted standing, posts bunching labour as a separate cash debit, rebuilds the delivery outcome from persisted misses/bookings, persists the standing update that the next sale reads, and ignores caller price/grade aliases. Two Medium defects: a negative channel premium is clamped to zero (the cull channel's -60% is dropped), and the florist channel shares the elevator-staff buyer contact, so its standing is lumped with the elevator's.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Accepted grades | [stage-2-accepted-grades.md](stage-2-accepted-grades.md) | works |
| 3 Standing premium | [stage-3-standing-premium.md](stage-3-standing-premium.md) | works |
| 4 Daily bunch capacity | [stage-4-daily-bunch-capacity.md](stage-4-daily-bunch-capacity.md) | works |
| 5 Bunching labour | [stage-5-bunching-labour.md](stage-5-bunching-labour.md) | works (literal wage) |
| 6 Standing feedback | [stage-6-standing-feedback.md](stage-6-standing-feedback.md) | works |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | works (shared contact) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
