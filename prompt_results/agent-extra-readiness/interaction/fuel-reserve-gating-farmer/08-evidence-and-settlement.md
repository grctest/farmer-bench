# 08 — Evidence and settlement

**Stage goal:** a fixed-seed year shows fuel state changing decisions and cash,
or it is cosmetic.

## What the seed-1 dispatcher can show

Full-day evidence through the public tool surface (probes 01–06, all seed 1):

1. **Fuel state changes a decision.** `probe-03`:
   - 0 L → `activate_work_order` = `FUEL_EMPTY` → refuel 100 L → `activate` = `OK`.
   - 6 L → `activate_work_order` = `FUEL_RESERVE_INSUFFICIENT`
     (`requiredL: 15.54`).
   - 25 L → order runs, clamps to 5 L, pauses `"machine refuel — tank dry"`.
   - `probe-06`: the dry tick emits `FUEL_RESERVE_LOW` (`v6.fuel.lowReserveCount: 1`,
     `notices` entry with `enablingTool: refuel`), refuel restores usable fuel
     and re-activation succeeds.
2. **Fuel state changes cash and the books.** `probe-04`:
   - cash −40500 for a 300 L yard order,
   - inventory +40500 on arrival, `fuel_expense` +12000 when 100 L is drawn
     into the tractor,
   - the subsequent 77.66 L burn posts only 422 c of wear (no second fuel debit).
   `probe-06`: cash moved only by the 500 c wear while a 100 L draw reclassed
   12000 c from inventory.
3. **The reserve is consumed by all three decision paths** — burn clamp, tick
   pause, and activation/pre-flight refusal (see 04/05).
4. **Delivery timing is deterministic and observable** — `dueDay = day + 1`,
   `FUEL_DELIVERED` notice, lot `valueCents = amountCents` (`probe-02`).

## Year-scale evidence: not available in this pass

- A full 365-day live dispatcher year was not run (≈10 s+ per simulated day; a
  full year is >1 h in this container, as the task brief notes).
- The committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` was inspected by `probe-06`:
  three attempts (`seeds 1,2,3`), each with only
  `{seed, outcome, openingNavCents, terminalNavCents, profitCents, profitable,
  harvestedCropLots, finalHash}` — **no fuel fields at all** (`fuelMentions: 0`).
- No other committed reference artifact names fuel or diesel
  (`docs/reference/` contains the scripted-year baseline and a wheat 730-day
  baseline; grep for `fuel` returns nothing).
- Therefore the following remain **unverified at year scale**:
  - total annual fuel spend and its share of operating cost,
  - whether bulk buying stays optimal across a year of shocks (the diesel quote
    path reads active fuel supply shocks and the macro coupling —
    `dieselQuoteCentsPerL`, `machinery.ts:1499` — so price moves are source-real,
    but no year probe exists),
  - whether the reserve gate ever blocks a season-critical pass in practice.

## What is cosmetic vs real (verdict on the lens)

- **Real**: burn draws the physical tank (`probe-03`), the reserve floor gates
  activation and pauses work (`probe-03`), delivery prices and posts to the
  ledger (`probe-02`, `probe-04`), and bulk tiers change what is paid
  (`probe-05`). None of the fuel mechanics is display-only.
- **Cosmetic / dead**:
  - the tillage `fuelMultiplier` on on-board tank machines (F4),
  - the `fuel` expense account on the standard tank path (always 0, F3),
  - any "burn forecast" the agent might hope for (F5 — it does not exist).

## Year-scale evidence gaps to close

If a full year is possible, the minimal evidence still missing is: a 365-day
seed-1 run that records the `fuel_expense` total, the count of
`FUEL_RESERVE_LOW` / `FUEL_EMPTY` / `FUEL_RESERVE_INSUFFICIENT` refusals, the
number of pump vs yard litres, and the number of dry-tank work-order pauses.

## Evidence

- `probes/probe-06-settlement-evidence.seed1.out` (`referenceArtifact` block:
  `attemptKeys`, `fuelMentions: 0`).
- `probes/probe-03-burn-reserve-gating.seed1.out`,
  `probes/probe-04-cost-posting.seed1.out`,
  `probes/probe-05-economy.seed1.out`.
- `docs/reference/scripted-year-baseline.json`.
