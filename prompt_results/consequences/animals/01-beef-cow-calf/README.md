# Consequence audit — beef cow and calf

Scope: the `beef_cow_calf` enterprise and only the shared systems that couple to it
(reserves, disease, care, grazing/housing, sale gate, processing, disposal, ledger/NAV).

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2, 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd (individual gets a full beef table) |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for carry-over) |

Runtime is **not re-probed**. No fixed-seed dispatcher probe was authorized for this
audit. All reachability statements below are source-derived; they can prove an
impossibility (e.g. a window outside the horizon) but cannot prove a dispatcher path
succeeds at runtime.

## Evidence classes

- **source-verified** — read directly in current source, with `file:line`.
- **committed-artifact** — taken from `lat.md/` design text, not rechecked in source.
- **runtime-probed** — none in this audit.
- **historical** — prior audit knowledge only.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

- **Technical support: Partial.** The live herd tick, reserve/hunger/thirst, condition and
  mortality settlement, disease introduction and quarantine, care-ledger penalties,
  the authoritative sale gate, cull/grade pricing and the ledger are implemented and
  wired. Several advertised consequences are advisory, opt-in, or only disclosed rather
  than enforced (see findings).
- **Economic result: Partial.** Cull value is condition-discounted
  (`livestock-breeding.ts:108`) and welfare/procedure-adjusted at every outlet
  (`livestock-sale-gate.ts:428`), and livestock is scored at a 0.85 forced-sale haircut
  (`scoring.ts:798`). But no beef herd is seeded at opening (`scenario.ts:228-242`), so the
  enterprise must be bought before any consequence is reachable, and the disposal
  compounding seam does not match its documented opt-in contract.

## Enhancement pass

Re-verified all 3 findings against current source: 3 confirmed, 0 corrected, 0 invalidated,
2 new (NEW-01, NEW-02, both in the shared disposal-compounding settlement). The verdict is
unchanged. F-01's fix is shared with `02-feedlot-cattle` and `03-dairy-cow-and-milk` F-01;
there is one canonical owner of that fix (`finance/lifecycle-night.ts`), not three.

## Coverage caveats

- Opening `LIVESTOCK` contains only layer `H-001`; a beef herd must be bought via
  `buy_livestock` and its generated `herd.id` read from state. No generated ids are
  invented here.
- `survivorsAfterDays` (`calibrated-livestock.ts`) is advisory and is **never** credited
  with a death or sale.
- The full feedlot/dairy-specific handlers are out of scope except as coupling paths.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
