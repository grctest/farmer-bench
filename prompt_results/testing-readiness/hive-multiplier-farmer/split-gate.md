# Path: split health gate

Scope: whether an unhealthy or withdrawn colony is refused a split. Docs:
`lat.md/livestock.md#Apiary#Shared apiary gates`,
`lat.md/tool-domains.md#Bee and apiary actions`.

## Authoritative gate

`splitGate` (`src/farmbench/engine/apiary-gates.ts:87-124`) blocks when:

- the colony is not queenright (`:95-97`; an undefined status is treated as
  queenright),
- population < 10,000 (`:98-100`),
- `healthPct < SPLIT_MIN_HEALTH_PCT` = 50 (`:34`, `:101-103`),
- inside a honey withdrawal (`honeyWithdrawalUntilTick > ticks`, `:104-109`),
- syrup reserve < 5 kg (`:110-112`),
- inside split recovery (`lastSplitTick > ticks`, `:113-115`),
- too late in the season (`day > 365 - recoveryDays`, `:116-122`), with the
  catalog `requeening_recovery_days` or `SPLIT_RECOVERY_DAYS` (25, `:22`,
  `:117`).

## Split handler

`manageBeesSplit` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`,
gate call at `:1032`) returns `VALIDATION_ERROR` with `splitBlockers` when the
gate is not ready (`:1033-1045`), then:
`CAPACITY_EXCEEDED` at `max_colonies` (`:1046-1054`), `LABEL_VIOLATION` for mite
treatment or withdrawal (`:1055-1068`), `INSUFFICIENT_INVENTORY` for the missing
colony lot (`:1069-1101`), `VALIDATION_ERROR` for the daughter id collision and
empty halves (`:1104-1125`), then creates the daughter with half population,
honey, syrup and winter deficit (`:1126-1176`) and posts the split cost to
`veterinary` (`:1177-1190`).

The gate is authoritative for the health and withdrawal objective: a split
cannot leave an unhealthy or withdrawn source, and the handler adds the
mite-treatment check on top.

## `deriveSplitReady` divergence

`deriveSplitReady` (`src/farmbench/engine/bees.ts:346-355`) checks only
queenright, population >= 10,000, no withdrawal and syrup >= 5 kg. It ignores
health (`SPLIT_MIN_HEALTH_PCT`), split recovery and the season cutoff, so it can
report `true` for a colony `splitGate` refuses. Its only consumers are tests
(`tests/unit/engine/bees.test.ts:747-766`); the observation uses `splitGate`
(`src/farmbench/engine/observe-views.ts:3792-3793`). The lat doc
(`lat.md/livestock.md#Apiary`) describes `deriveSplitReady` as publishing split
readiness, so the divergence is a documentation/behaviour mismatch rather than
an exploitable path. See `findings-and-fixes.md` F4.

Runtime behaviour not re-probed.
