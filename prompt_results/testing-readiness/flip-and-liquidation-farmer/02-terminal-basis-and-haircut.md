# Terminal basis and forced-liquidation haircut

## Intent

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth and
"bankruptcy forces the liquidation basis"; scores always carry both holding and
forced bases so snapshots, drivers and leaderboards cannot silently disagree.
`lat.md/design-decisions.md#Gameability resistance`: `scoreFarmRun` always
carries both bases, and `terminalLiquidationBeatsHolding` proves terminal
liquidation cannot beat holding.

## Current implementation

- `src/farmbench/engine/scoring.ts#scoreFarmRun` (`scoring.ts:1291-1367`):
  - bankruptcy is authoritative over a caller-supplied outcome
    (`1297-1300`);
  - opening is always the holding mark; terminal is holding only for
    `completed`, otherwise forced (`1321-1322`, `1343-1347`);
  - both bases are published as `openingBases`/`terminalBases`
    (`1356-1363`).
- `FORCED_LIQUIDATION_HAIRCUTS` (`1054-1080`) is the only haircut table;
  `forcedLiquidationBreakdown` (`1370-1376`) runs the same `navCore` as
  `computeNav` with that table. `assembleNav` (`880-1014`) applies one factor per
  bucket with a single rounding, and no bucket is multiplied twice.
- `terminalLiquidationBeatsHolding` (`1768-1784`) compares
  `computeNav(state).total` with the forced mark minus deferred-sale clawback
  and accrued liabilities. It is a comparison, not an assertion; one exploit
  probe consumes it (`validity/exploits.ts:684`).

## Runtime probe (opening states)

| Seed | holding | forced | forced - holding | beatsHolding |
| --- | --- | --- | --- | --- |
| 1 | 22,511,000 | 17,592,600 | -4,918,400 | false |
| 2 | 22,511,000 | 17,592,600 | -4,918,400 | false |
| 42 | 22,511,000 | 17,592,600 | -4,918,400 | false |

`runtime-probed`. Scoring the same state as `bankrupt` gave
`terminalBases.holding = 22,475,815` and `terminalBases.forced = 17,557,415`
(both 35,185 lower than the raw marks), because the NPC-capacity adjustment is
computed once from the selected forced basis (20 bps of 17,592,600) and applied
to both bases (`scoring.ts:1250-1278`, `1317-1342`). If it had been computed
per basis, the holding adjustment would have been 20 bps of 22,511,000 = 45,022,
so the published holding audit value (22,475,815) is 9,837 higher than an honest
holding mark would be (22,465,978) - a hidden uplift in the non-selected basis,
not in the score.

## Structure-condition add-back

In the forced basis the book-only quality overlay is zeroed, but a negative
structure-condition write-down is partly added back so the forced mark cannot
go below zero (`scoring.ts:925-942`):

- holding environmental quality = `q - w` (q other quality, w structure
  write-down);
- forced = `q - 0.5w - p` (p other positive quality), plus structures at `0.5R`
  instead of `R`;
- total forced - holding = `0.5(w - R) - p`.

When the write-down exceeds the structure resale value, that term is positive
and the forced basis can exceed holding - the opposite of the haircut's intent.
The probe states had `beatsHolding=false`, but this is a conditional
source-derived risk, not an invariant enforced by code. See F3.

## Assessment

- Bankruptcy forces the liquidation basis: **holds**.
- Both bases always carried: **holds**.
- Haircut applied once: **holds** (`assembleNav` single fold).
- Terminal liquidation cannot beat holding: **holds on probed states**, not
  guaranteed for pathological structure write-downs, and the audit pair is not
  basis-independent (F2).
