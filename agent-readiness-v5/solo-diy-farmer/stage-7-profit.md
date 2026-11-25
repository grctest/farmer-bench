# Stage 7 — Profit

## Intent and design citations

`lat.md/scoring.md#NAV and outcomes` defines holding/forced NAV and profit. `lat.md/validity-evidence.md#Baselines` describes the committed scripted-year reference and its limits. The prompt asks whether a fixed-seed 365-day solo year ends with positive NAV under one person's hours.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | Profit is not a tool mutation; it is computed by `scoreFarmRun` from opening and terminal state. |
| Availability | N/A | Scoring is available to completed/bankrupt runs through runner/season APIs. |
| Dispatcher route | Works | Tool calls mutate state; `scoreFarmRun` reads the settled terminal state and selects holding basis for completed outcomes (`src/farmbench/engine/scoring.ts:718`). |
| State mutation | N/A | Scoring does not mutate farm state. |
| Scheduler / capacity | Material impact | One solo slot limits field concurrency, but owner-hour accounting is inaccurate and machine capability can select the wrong cost basis (F02/F06). |
| Night settlement | Material impact | Fixed obligations settle in canonical order. Starting rent is understated by `0.12` (F17), and other fixed-cost/yield calibration remains externally incomplete. |
| Observation | Works | `finance.navCents` follows the same terminal-basis rule as scoring (`src/farmbench/engine/observe.ts:1273`). |
| Invariants | Works | NAV breakdown reconciliation and ledger balance guard the score (`src/farmbench/engine/scoring.ts:806`). |
| Economics | Fails strict goal | Committed seed 1 is unprofitable; seeds 2–3 are profitable only for the shipped driver, which includes ancillary custom-work income and incorrect machine binding. |
| 365-day feasibility | Not proven | No source-only argument establishes a positive NAV for a strict farm-only solo year. |

## Committed evidence

`docs/reference/scripted-year-baseline.json` records:

| Seed | Profit | Profitable | Outcome | Harvested crop lots |
|---|---:|---|---|---:|
| 1 | **−470,673¢** | false | completed | 1 |
| 2 | +883,993¢ | true | completed | 1 |
| 3 | +1,511,275¢ | true | completed | 1 |

`scripts/check-reference-year.ts:39` validates published profitability flags in both directions against recomputed profit and a one-cent floor. The script was read, not run. The artifact was not regenerated or independently recomputed in this audit.

## Why this is not a strict solo-profit proof

### F01 — Critical — fixed-seed strict solo profitability is not established

The reference driver is owner-only in the sense that it never hires, delegates, or books a contractor. It is not a farm-operations-only profit proof:

- It requests 8,500¢/day of ancillary custom-work income (`src/farmbench/runner/scripted.ts:28`, `:657`). At its intended afternoon placement, the phase cap is 9,000¢ (`src/farmbench/engine/ancillary-income.ts:22`), so the requested annual amount would be 3,102,500¢ before the 4,000,000¢ season cap. The artifact does not publish the realized `custom_work` balance, so the exact contribution is not artifact-verified.
- `record_ancillary_income` accepts caller-supplied `rateCents`/`units` whenever no offers have been posted, posts the resulting `custom_work` credit, and does not add the declared owner hours to wellbeing (`src/farmbench/tools/registry/finance.ts:1657`, `:1719`, `:1871`). This is F08.
- The driver binds harvest to the utility tractor; current capability checks allow it, and fuel/wear use the tractor basis. This is F02.
- Starting annual rent is 108,000¢ rather than the catalog's 900,000¢ because of the `0.12` factor. This is F17.
- Seed 1 remains negative even for the shipped driver. No dedicated strict no-hire band or farm-only profit subtotal is published.

### F08 — High — ancillary income is caller-priced and owner-hour-free

When `listedOffers.length === 0`, the handler falls back to caller `rateCents` and `units`; there is no requirement to post an offer first. It checks `ownerHours` against a constant 12-hour allowance rather than remaining state hours, then never calls `addOwnerHours` or updates `workedHoursToday`. A solo agent can repeatedly book capped custom-work cash without competing with farm work in the capacity model.

### F17 — Medium — starting rent is understated

The catalog's annual per-acre rent times 40 acres is 900,000¢. `buildStartingState` multiplies by `0.12`, producing 108,000¢ and two 54,000¢ installments. This lowers both cash cost and opening lease liability relative to the published catalog term.

### F18 — Medium — profitability documentation has regressed

The current artifact's profits are −470,673 / +883,993 / +1,511,275¢. Root `README.md:3`, `lat.md/validity-evidence.md:11`, `lat.md/agent-readiness.md:77`, and `lat.md/remediation-state.md:33` still print the older −478,835 / +945,707 / +1,469,650¢ values. Prior S12 was FIXED in v4 but is REGRESSED after the latest artifact regeneration. No documentation was modified in this audit.

## Exact fix direction

- Publish a dedicated strict-solo reference that excludes ancillary/custom-work income, reports farm operating profit separately, and records machine IDs used for each operation.
- Require custom-work income to settle only against a posted, state-derived offer; charge declared owner hours to the shared labor ledger and enforce remaining daily capacity.
- Correct machine binding so harvest uses a capable combine/header and the correct fuel/wear basis; then regenerate the reference under the golden/changelog protocol.
- Replace the rent `0.12` factor with the catalog annual product or supply an explicit sourced adjustment.
- Recalibrate fixed costs/yields with external data before asserting a higher profitability floor; update all prose that quotes reference values when the artifact changes.

## Stage verdict

**FAILS THE STRICT PROFIT GOAL.** The committed reference is honestly flag-based and 2/3 profitable, but seed 1 is negative and the profitable seeds are not clean evidence of one-person farm operations alone.
