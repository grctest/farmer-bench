# Farm security controls entity audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **"standard
diversified farm"**, horizon **365 days**. No dispatcher/harness probe was run (not
authorized); runtime is **not re-probed**. `rg` is unavailable here; equivalent
Grep-tool / `grep -rn` patterns are recorded in `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support:** the four-control catalog, priced install, bounded records,
  a live `theftDeterrenceFactor` consumed by the Night theft settlement, and a
  status tool all exist. But the patrol leg is dead in the only consumer, alarms are
  bookkeeping with no loss path, and controls lapse after one season.
- **Economic result:** source arithmetic shows controls cannot pay back in one
  season. Theft fires at most once per crop year (`events.ts:776-793`) with a
  maximum loss of 25,000c (`finance/transfers-night.ts:172-180`); the cheapest
  control costs 45,000c (`farm-security.ts:37-43`) and even a maximal stack to the
  0.05 floor saves at most 23,750c. This is a source-derived impossibility, not a
  measured run.

## Index

| File | Stage |
| --- | --- |
| `stage-01-catalog-identity.md` | Catalog identity |
| `stage-02-install.md` | Install |
| `stage-03-patrol-alarm.md` | Patrol and alarm |
| `stage-04-deterrence.md` | Deterrence |
| `stage-05-settlement.md` | Settlement |
| `findings-and-fixes.md` | Ranked findings with fixes and regression scenarios |
| `verification.md` | Evidence, commands and classes |

## Finding counts

Critical 0, High 1, Medium 4, Low 3.

## Enhancement pass

- Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
- 8 original findings: 6 confirmed, 2 corrected (FS-03 alarm outcome scope, FS-07 generated schema),
  0 invalidated; 0 new.
- Counts unchanged: **Critical 0, High 1, Medium 4, Low 3**.
