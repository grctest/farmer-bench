# Manure storage weather farmer — audit index

**Verdict: MOSTLY FUNCTIONAL — physical fill, single-debit drawdown, cured-compost application and settled export all mutate real state; the compost winter/variance gate diverges from the documented contract.**

Lens: physical pit, lagoon and stockpile fill, winter-spread bans, overflow, haul export and finished-compost application must settle real cash and nutrient value rather than act as a notice. Persona: an AI agent running a fixed-seed (`--seed 1`) 365-day season for profit. **Method: source-verified only** — no runtime probe was run (`bun` unavailable); findings are traced to current `src/` caller chains, not to older audit folders.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Capacity/fill/cadence exposed |
| 2 Accrual and single debit | [02-accrual-and-single-debit.md](02-accrual-and-single-debit.md) | Real, but two labelled estimators |
| 3 Night effects | [03-night-effects.md](03-night-effects.md) | Overflow fine + cure labour live |
| 4 Compost gates | [04-compost-gates.md](04-compost-gates.md) | **Variance gate missing** |
| 5 Export | [05-export.md](05-export.md) | Settled lot, no double credit |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 1 High, 2 Medium, 1 Low |

**Design anchors read:** `README.md`, `lat.md/environmental-systems.md#Manure storage and valorization`/`#Manure management`/`#Manure application`/`#Waste handling`, `lat.md/weather.md#Daily weather` (all non-test docs). Home life and succession are out of scope.

**Headline:** `advanceManureStorageNight` is genuinely wired into `finance-system.ts` and charges overflow; `haulManure` both credits cash and mints an already-settled lot that `registry/manure.ts` retires without a second credit. The one substantive break is stage 4: `applyFinishedCompost` uses the legacy calendar-only winter ban and never consults `manureVarianceActive`, so a state-issued DNR variance cannot lift the compost efficacy cut as the docs promise.
