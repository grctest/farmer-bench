# 07 — Repeatable and economical

A second cycle works, guard paths fail safely, and a fixed-seed 365-day run can
reach a terminal state without harness faults. Technical support and economic
viability are reported separately.

Evidence class: **source-verified** only. No fixed-seed dispatcher probe was
authorised, so repeatability and terminal-state reachability are **not
runtime-verified**.

## Technical support (source-derived)

- **Repeatability of assignment:** `setWorkerSpecialty` is idempotent in effect
  (upsert seam); a second season re-uses the same worker and seam.
- **Repeatability of milking:** the per-phase milk accrual (`productUnitsPerHead`
  ÷ 4) means a 2× routine (morning + afternoon) and a 3× routine (M/A/E) are
  both executable; `milkingsToday` resets at Night so the next day starts clean.
- **Guard paths:** each gate returns a specific code and leaves state
  recoverable (see [05-observable-recoverable.md](05-observable-recoverable.md)).
- **Second-season persistence:** specialty, skill, `milkingsPerDay`, herd SCC,
  mastitis and withdrawal ticks are plain persisted state and are validated by
  the invariant hub; no year-boundary reset clears them.
- **Harness faults:** the collect path has no throw path for caller-controlled
  values (caller `tankTempC`, `workerAvailable`, `skillFactor`, `milkFatPct` are
  ignored/reported), and `milkAndBlock` is a pure helper.
- **Not verified:** a fixed-seed 365-day end-to-end run was not executed.

## Economic reconciliation (source-derived)

| Term | Source | Sign |
|---|---|---|
| Milk revenue | catalog price × units at `sell_product`, multiplied by the frozen component/SCC factor and `workerSkillFactor` | + |
| Quality deductions | SCC discount, calibration penalty (×0.9 components), tank dump share, residue disposal | − |
| Withdrawal | blocks the lot outright (`WITHDRAWAL_BLOCKED`) — no revenue minted | 0 |
| Wages | `parlorMilkingHours(head, milkingsPerDay)` × worker band rate, settled once per herd-day |
| Payroll penalty | `payrollPenaltyCents` (compounded) if not paid within `PAYROLL_DEADLINE_DAYS` | − |
| Workers' comp | `workersCompPremiumCents(wagesPayable)` even with no claim; claims post on injury | − |
| NAV | milk lots in inventory; `wagesPayableCents` as a payable; herd value | ± |

### Viability caveats (not a profitability claim)

- No separate milker wage band exists, so pay is the underlying role band; there
  is no milker-specific premium to reconcile.
- The day wage is posted on the first session for the whole scheduled day
  (MILK-11), so a herd that runs fewer sessions than scheduled still pays the
  full day.
- The stall/volume mismatch (MILK-01) means the parlor's 6-stall cap does not
  scale the collected volume; any subset of `animalIds` drains the whole bucket.
- Milker profitability is **not established** by this audit and must not be
  inferred from the scripted reference or a single seed.

## Stage verdict

**Not established.** Technical support is plausible from source but not
probed; economic viability requires a fixed-seed 365-day run.
