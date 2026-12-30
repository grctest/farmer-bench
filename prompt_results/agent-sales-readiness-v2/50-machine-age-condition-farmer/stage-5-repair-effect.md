# Stage 5 — Repair effect

## Scope

Does a repair improve condition and condition-scaled resale value in live state?

## Verdict

**Yes — and it goes further than `lat.md` says: a repair *increases* scored NAV
by design, because the quote is priced off current resale while the uplift is
priced off the full-condition basis.**

Live chain:

`repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts`, order 46) →
`machineRepairQuote` (`machinery.ts#machineRepairQuote`) →
`dealerRepairQuoteCents` (`machinery.ts#dealerRepairQuoteCents`) →
`repairQuoteCents(currentResale, gainPct, express)` → `repairMachine` →
`withRecomputedResale`.

- Quote basis: `realisticResaleValueCents(machine, machine.condition)` (current
  condition) × `gain%`.
- NAV uplift: `repairValueGainCents` = `realisticResaleValueCents(restored) −
  realisticResaleValueCents(current)` = `fullBasis × gain%` (linear in condition).

Because current resale is `condition%` of the full basis, the charge is
`condition%` of the uplift. At low condition the repair is **NAV-positive**.

Seed-1 probes (`utility_tractor_75`, 3,200 h, cond 65):

| Repair | Cost (cash) | Resale gain (NAV) | Net NAV |
|---|---:|---:|---:|
| dealer, +20 → 85 | 67,500c | 103,846c | **+36,346c** |
| dealer, +35 → 100 | 118,125c | 181,731c | **+63,606c** |

The tool's own response reports `netNavCents: 63606` and `valueGainCents:
181731`, confirming an agent can move scored NAV upward with no revenue.

Beyond the repair the machine is marked `outOfService` with `readyTick` and a
second repair is refused (`REPAIR_ALREADY_PENDING`), so the same machine cannot
be farmed twice in one visit.

Yard repair (probe with a 100,000c spare-parts lot and owner labour): labour
33,750c + parts 100,000c = 133,750c against a 103,846c NAV gain → **−29,904c**,
so the yard path is not automatically positive (parts cost dominates).

## What works

- Condition and resale genuinely mutate in live state.
- Quote, ledger debit, condition and resale all share one authority.
- Repair downtime and re-entry guard are enforced.
- Repair is idempotent by ledger once-key.

## What is broken

- **Repair compounds NAV** — directly contradicting `lat.md/machinery-labor.md`,
  which states a repair `cannot compound NAV`. The formula charges the current
  resale while crediting the full-basis uplift, leaving `condition%` of the gain
  as free NAV.
- The published `publishedQuoteCents` (full-basis `repairQuoteCents`) is
  ~8× the charged quote (553,846 vs 67,500) and is reported as an audit field; it
  is just noise for an agent.

## Fixes

- In `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`, price from
  `repairValueGainCents(machine, conditionGainApplied)` rather than
  `realisticResaleValueCents(machine, machine.condition)` so the cash charge
  equals the NAV uplift (dealer = NAV-neutral; yard = half of that). Or, if
  repair is intended to compound NAV, change the `lat.md` sentence to say so
  explicitly and add a validity/exploit probe for the repair loop.
- Drop or rename `publishedQuoteCents` so an agent is not handed two conflicting
  quotes.

## Evidence

| Claim | Evidence |
|---|---|
| Repair raises condition and resale | `runtime-probed` (`--seed 1`) — 65→85, 337,500→441,346 |
| Repair is NAV-positive (+36,346 / +63,606) | `runtime-probed` (`--seed 1`) |
| Yard repair net −29,904 with a 100,000c parts lot | `runtime-probed` (`--seed 1`) |
| Doc says repair cannot compound NAV | `source-verified` — `lat.md/machinery-labor.md` |
| Quote basis vs. uplift basis difference | `source-verified` — `dealerRepairQuoteCents`, `repairValueGainCents` |
