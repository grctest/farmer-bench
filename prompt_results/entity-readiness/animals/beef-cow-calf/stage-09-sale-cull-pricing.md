# Stage 9 - When to wean, sell or cull, and price by quality

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** The wean gate, cull classes and state-derived quotes exist and enforce withdrawal; but `daysOpen` is never written and any open status immediately yields `open_cow` (C-F03), and calf price does not vary with weight above the wean gate (C-F04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `wean`, `process_livestock`, `cull_livestock`, `get_cull_quote`, `sell_product`. |
| Reachable | PASS | Owned herd; wean gate age/weight; sale gate. |
| Executed | PASS | `weanFollowup` records; `cullClassForHerd` classifies; cull handler pays.
| Effective | PARTIAL | Open-cow class fires on every open status; daysOpen never advances; calf price flat.
| Observable | PASS | Quote publishes class, monthsLate, reason, price.
| Settled / durable | PASS | Cash once, book value removed.
| Repeatable | PASS | Further sales.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Classify | read | any beef herd | `cullClassForHerd` | open = status open OR daysOpen > 90 OR condition <= 2 | n/a | herd state | quote | n/a | `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Wean | `wean` | eligible | `weanFollowup` | `weanedHead` | n/a | herd | premium | none | `registry-livestock-followups.ts#weanFollowup` | source-verified |
| Quote | `get_cull_quote` | owned herd | `cullQuoteForHerd` | class, months late, price curve | n/a | none | quote | n/a | `registry-livestock.ts#cullQuoteForHerd` | source-verified |
| Sell calf | `process_livestock` | eligible | `process_livestock` | remove head, mint lot | n/a | lot, herd | grade | cash at sale | `tools/registry/animal-care.ts#process_livestock` | source-verified |
| Cull | `cull_livestock` | owned herd | cull handler | remove head, payout | n/a | herd, genetics | class | cash | `tools/registry/animal-care.ts` cull handler | source-verified |

## Findings in this stage

- **C-F03 (High)** - `daysOpen` is read by `cullClassForHerd` (and published in status) but no code assigns it, so the >90-day branch is unreachable; meanwhile `herd.breeding?.status === 'open'` is true immediately after every calving, so a freshly calved cow is labelled `open_cow` with monthsLate 0. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#c-f03).
- **C-F04 (Medium)** - a calf sold at 180 days and one sold at 500 days settle the same 150,000c/head before grade; holding longer only costs feed. [findings-and-fixes.md](findings-and-fixes.md#c-f04).

## Positive evidence

- Weaning is refused below 180 days/weight floor with a specific `WEAN_NOT_READY` and the gate data.
- Cull quotes are state-derived and a caller price is ignored; withdrawal blocks the sale before cash moves.
- Too-early culling is at least visible: the quote publishes the class and reason, and a lawful cull still settles.

## Negative evidence / gaps

- The open-cow signal is wrong at both ends (immediate for fresh calvers, never for long-open cows) (C-F03).
- Calf weight is not priced (C-F04), so the "sell too late wastes feed" cost is one-sided: no offsetting heavier-calf revenue.
