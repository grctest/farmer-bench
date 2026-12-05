# Stage 5 — Dystocia

Verdict: **Partially functional** (source-verified). Automatic Night calving
and paid `assist_birth` share the sire/dam risk model and both book births
once, but the assisted path banks a colostrum newborn for a lost calf and can
deliver up to 7 days early at full value.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock action=assist_birth` (method jack/vet/section) | establish enum; handler table husbandry | `assistBirthLivestock` | fee posted; head +0/+1; dam health penalty; `recordHerdBirth(...,2L)`; birth or death movement | — (sync action) | `colostrum.newborns`, `breeding:open`, `newbornHead` | result severity/fee/calfLost; `DYSTOCIA_LOSS` code on loss | method fee debit veterinary/credit cash, cash synced | `tools/livestock/registry-livestock-husbandry.ts:760-914` | Partial — CN-G6 |
| `manage_livestock action=parturition`/`calving` | husbandry table | `parturitionLivestock` | litter added, genetics written, `recordHerdBirth(litter×2)`, birth movement | — | same | `colostrumReserveL`, status | none (no fee) | `registry-livestock-husbandry.ts:1439-1553` | Partial (no risk roll — see trace) |
| Night natural calving | engine internal | `advanceHerdGestation` → `dystociaAtCalving` (dam-side substitution when sire unknown) | birthGain stacked; lost calf: 0L reserve + death movement; live: reserve `gain×2` + birth movement | `advanceHerdForTick` | same | `DYSTOCIA` notice | none | `engine/livestock-tick.ts:775-789,952-984,1798-1822`; `engine/livestock-husbandry.ts:635-678` `dystociaAtCalving`; `engine/livestock-ration.ts:609` `dystociaRisk` | Pass (reference path) |

## Trace

- Risk model (`dystociaRisk`, ration:609) is shared; tick substitutes a
  dam-side sire weight when none recorded (`herdWithDamSideWeight`,
  tick:955-970) so bought-bred herds still roll; `dystociaAtCalving` returns
  calm when sire weight is undefined **and** no substitution occurred — tick
  path covered, direct helper callers must substitute (handler does not:
  `assistBirthLivestock:790-798` passes only recorded sire/dam weights, so an
  unweighed sire yields the default-risk branch of `dystociaRisk`).
- Assist economics: fees `ASSIST_FEES_CENTS` by method (jack cheap / vet /
  section surgical, handler:805-810); cash pre-checked (811-817,
  `INSUFFICIENT_FUNDS`); skill from `routineOperatorSkill` (state-derived,
  caller `skill` echoed ignored at 909); jack loss seeded on `livestock`
  stream scaled by `(2-operatorSkill)` (823-843); section always saves calf,
  dam −5 health.
- **Lost-calf colostrum (CN-G6, Medium):** assist calls
  `recordHerdBirth(..., COLOSTRUM_LITRES_PER_CALF)` unconditionally
  (855-872) even when `calfLost`, so `newborns` and reserve increment for a
  dead calf (death movement appended after, 874-882). Tick path correctly
  passes `0` litres when `calfLost` (tick:1801-1803). Agent can “feed” the
  lost calf; cover denominator corrupted for that herd-day.
- **Early-assist window (Low):** assist accepted from `gestationDays-7`
  (766-780) and credits a full live calf with no prematurity penalty;
  `parturition` requires full term (`NOT_DUE` with `dueInDays`, 1468-1479)
  and applies **no dystocia roll at all** — a term manual parturition always
  succeeds with full litter. Two manual doors, different physics.
- Double-birth guard: both manual paths require `breeding.status:'bred'` and
  reset to `open` on completion, so a second call same day cannot re-credit;
  Night gestation (`advanceHerdGestation`) likewise single-due tick. Birth
  movement written once per credited birth (assist 883-890, parturition
  1524-1531, tick 1815-1822), deaths once (assist-tick lost-calf branches).

## Gates

Exposed ✓ (actions in husbandry table 1562-1565; advertised enum/Description
omissions are audited in 68 — here `assist_birth` **is** in
`MANAGE_LIVESTOCK_ACTIONS:3284`). Reachable ✓ (bred + window + cash).
Executed ✓. Effective: Partial (CN-G6). Observable ✓ (severity/note/result).
Settled ✓ fees; births value step see stage 6. Repeatable ✓ (next gestation).
