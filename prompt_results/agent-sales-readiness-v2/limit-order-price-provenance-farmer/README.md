# Limit-order price provenance farmer — audit index (re-run)

Narrow sales/valuation lens: the two documented price surfaces an order-driven
farm depends on — **limit-order fills** and **catalog provenance for base
prices** — audited end-to-end against the public tool surface for a 365-day
season.

## Verdict

**PARTIAL.** The limit-order fill is a real settlement path (cash, inventory
and buyer standing move at the Night close), but the agent-facing order
surface is unsafe (a confirmed duplicate-id crash, uncancellable orders, a
crossing readout that disagrees with the fill engine, and a negative quantity
that sells the whole lot). The second surface is declared but not backed:
every crop base price is an `estimate`/`low` catalog literal that no
`PROVISIONAL_REGISTER` or `SOURCE_REGISTER` row covers, so the provenance
chain ends at a tag rather than a source.

## Method and constraints

- Read every non-test `lat.md` doc file plus `README.md` (per prompt §1); no
  `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` docs read.
- Traced the operational loop through source: tool registry, dispatcher,
  Night market pass, observation builder, catalog registers and calibration.
- **No test suite was run** (operator constraint: no `bun test`, no golden
  tests). Evidence is file/symbol pairs with live-caller chains, plus
  fixed-seed probes P1–P6 (`createRun({seed:'1'})`, one tool call or one
  Night pass each, run inline with `bun -e`; no test files, no 365-day runs).
- Every finding cites either a file/symbol pair with its caller chain, or a
  probe result recorded in the stage document.

## Probes actually run

All on `createRun({ seed: '1' })`, no test harness:

| # | Probe | Observed |
|---|-------|----------|
| P1 | One existing `SCHED-2`, then `place_limit_order` | tool allocated `SCHED-2` again; `assertStateInvariants` threw `state contains duplicate scheduled item IDs` |
| P2 | 1,000 bu corn lot, limit 1c, `expiresDay: 365`, then `settleLimitOrdersNight` | `LIMIT_ORDER_FILLED`, cash `+40,000c`, lot `1000 → 900`, order removed |
| P3a | Lot-only order at 350c | observation `crossing=false, engineQuote=0`; Night **filled** |
| P3b | Corn order at 450c | observation `crossing=true, engineQuote=460`; Night **did not fill** (lot quote 400c) |
| P4 | `quantity: -5` | accepted with no quantity stored; Night sold the whole 1,000 bu lot |
| P5 | No `expiresDay` | `dueDay` = today; order expired the same Night |
| P6 | Corn base price readout | live quote 460c, provenance `catalog:corn#provenance.economics`, confidence `low`, `evidenceStatusFor(...) = untracked`, zero register rows |

## Stage documents

| Stage | Document | Result |
|-------|----------|--------|
| 1 Orientation | `01-orientation.md` | PARTIAL — quotes and provenance readable; resting orders invisible until placed, no cancel, no stop, crossing readout wrong |
| 2 Order placement | `02-order-placement.md` | BROKEN — honest intent-only placement, but id collision, negative quantity and expiry traps |
| 3 Fill engine | `03-fill-engine.md` | WORKS with defects — `settleLimitOrdersNight` is live and settles cash; partial fills and lot fallback are unsafe |
| 4 Base prices | `04-base-prices.md` | WORKS at runtime, provenance weak — catalog overrides literals, but provenance is an untracked estimate |
| 5 Provenance registers | `05-provenance-registers.md` | MISSING for base prices — registers do not back crop prices (only fish is fully backed) |
| 6 Caller-price rejection | `06-caller-price-rejection.md` | WORKS for price authority; a few alias/echo gaps |
| 7 Settlement | `07-settlement.md` | WORKS — real cash, inventory and buyer-standing posting (P2) |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | EVIDENCE GAP — no fixed-seed 365-day artifact shows a limit fill; the named scenario proves intent only |

## Findings

See `findings-and-fixes.md` for the full severity-ranked list with fixes.
Summary:

- **High** F01 duplicate scheduled ids crash; F02 no cancel path + capped
  visibility; F03 crop base prices outside the register chain.
- **Medium** F04 crossing mismatch; F05 negative quantity sells the whole
  lot; F06 default same-night expiry and unpinned year; F07 first-lot
  fallback; F08 partial fill discards the remainder; F09 no stop orders;
  F10 registers unenforced at run creation; F11 dead `BASE_PRICES_CENTS` /
  literal seasonal profiles.
- **Low** F12 misleading enabling tool; F13 unit derivation from literals;
  F14 no 365-day fill evidence; F15 undiscoverable provenance-gap report;
  F16 notice cap can drop lifecycle evidence; F17 silently ignored price
  aliases.

## Folder map

```
README.md                     this index
01-orientation.md             stage 1
02-order-placement.md         stage 2
03-fill-engine.md             stage 3
04-base-prices.md             stage 4
05-provenance-registers.md    stage 5
06-caller-price-rejection.md  stage 6
07-settlement.md              stage 7
08-settlement-and-evidence.md stage 8
findings-and-fixes.md         severity-ranked findings with exact fixes
```
