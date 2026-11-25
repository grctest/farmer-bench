# Stage 2 — Age proxy

Engine hours proxy age, and the result is used in both live sale quotes — not merely for display. The 1,000 h/year ladder may not move within a single season, and no artifact reports hour totals.

## What works

- `machineAgeYears` (`src/farmbench/engine/machinery.ts:1111-1117`) is `floor(engineHours/1000)`, with a null-hours → 0 case and finite/non-negative validation.
- Live callers: `machineSaleQuoteCents` passes `machineAgeYears(machine.engineHours)` into `appraisalResaleCents` (`machinery.ts:1132-1139`); `auctionRealisedGrossCents` uses it for the age factor (`machinery.ts:1212-1215`); `get_machinery_status` publishes `estimatedAgeYears` (`tools/registry/machinery.ts:295`); `sell_machine` echoes `ageYears` in result data (`:626`).
- Used purchases start at 2,000 h (age 2) with condition 58 (`tools/registry/machinery.ts:434-445`), so the proxy immediately distinguishes used from new kit.

## What is broken or missing for an AI agent

- **Age may not move in one year.** `applyMachineWear` adds per-order `hours` to `engineHours` (`machinery.ts:175-198`), and the age ladder is 1,000 h. Whether a 365-day season logs another full 1,000 h is not published anywhere in `docs/reference/scripted-year-baseline.json`.
- **The proxy is explicitly provisional.** The comment at `machinery.ts:1106-1110` says a true acquisition-date field is a follow-up seam; [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]] names the helper as if authoritative.
- No tool returns `engineHours` after a specific job beyond the status read, so an agent cannot track progress toward the next age boundary.

## How to fix

- Publish cumulative `engineHours` and `estimatedAgeYears` in the reference artifact and add a seed-1 assertion that the 1,000 h boundary is crossed for an actively worked machine.
- If it is not crossed, retune `AUCTION_HOURS_SCALE`/the age ladder to the achievable season workload or add a real `acquiredYearIndex` field.

## Evidence

Source-verified: `machinery.ts:1111-1117,1132-1139,1212-1215,175-198`; `tools/registry/machinery.ts:295,434-445,626`. Runtime probe unavailable (F-08).
