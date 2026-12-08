# Breeding and genetics farmer — audit index

Narrow-lens audit of the herd-geneticist persona (select matings by index under an
inbreeding ceiling, time breeding windows and gestation, use synchronisation, timed AI and
embryo transfer).

## Overall verdict

**Partially functional -> Partially functional** (verdict unchanged).

- **Technical support:** genetics status, mating plans, breeding, pregnancy checks,
  parturition, sync protocols, embryo transfer, culling and movement records are
  registered and wired. Genetic merit reaches production through bounded, state-derived
  multipliers. The mating recommender has an inbreeding-precedence defect and some
  advisory projections are inconsistent with the live tick.
- **Economic result:** **Not established.** No fixed-seed 365-day dispatcher probe was
  authorized; genetic gain may not settle within one year.

Enhancement pass: BG-02, BG-03 and BG-04 were re-confirmed; BG-01 was corrected in
scope (the exported `selectMatings` shadowing is latent in the live mating path, which
always supplies the pair estimate, while the calving/embryo-transfer path is affected);
one new finding was added (NEW-01, unbounded `maxPairs` becomes a harness fault).
Counts: **3 confirmed / 1 corrected / 0 invalidated / 1 new**. Runtime not re-probed.

## Fixed evidence setup

| Item | Value |
| --- | --- |
| Seed | 42 |
| Ruleset | current |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Runtime | **not re-probed** |

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Mate selection](stage-2-mate-selection.md)
3. [Breeding windows](stage-3-breeding-windows.md)
4. [Assisted reproduction](stage-4-assisted-reproduction.md)
5. [Culling](stage-5-culling.md)
6. [Ledger bounds](stage-6-ledger-bounds.md)
7. [Profit](stage-7-profit.md)

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| BG-01 | Medium | Pair inbreeding is shadowed by an individual's recorded coefficient (scope corrected: live mating path protected; calving/ET path affected) |
| BG-02 | Medium | Dairy yield multiplier only rewards positive merit |
| BG-03 | Low | Genetics book-value premium sums incommensurate EPD units |
| BG-04 | Low | Herd-structure projection ages replacement animals into an existing cohort |
| NEW-01 | Medium | Unbounded `maxPairs` on mating_plan throws a harness-classified error |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
