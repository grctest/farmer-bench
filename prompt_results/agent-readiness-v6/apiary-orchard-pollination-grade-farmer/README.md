# 106 — Apiary-to-orchard pollination-grade farmer: audit index

## Verdict (separate axes, per prompt §3)

- **Technical support: NOT fully functional.** The pollination-contract →
  orchard seam is dead for pure perennial blocks (F106-03, High). Annual
  `CropStand` fields do consume rented hives at flowering and harvest, but a
  dedicated orchard block has no stand, four of five block crops have zero
  pollination sensitivity, and `harvestBlock` never reads pollination or a
  bloom-spray breach (F106-02).
- **Economic viability: NOT viable as stated inside one 365-day horizon.**
  Apple/grape/peach/cherry bearing ages are 4/3/3/5 years (F106-01); only
  provisional strawberry bears in year 1, and even strawberry has sensitivity
  0. This is source-derived arithmetic, not a runtime profit claim.
- **Runtime: NOT re-probed.** No tests, provider, lint, typecheck, or
  `lat check` were run (operator hard constraint). Every material claim is
  labelled **source-verified** unless marked otherwise. No dispatcher path is
  claimed to succeed at runtime.

## Persona parameters (fixed, hypothetical — not executed)

| Parameter | Value |
|---|---|
| Seed | `106-apiary-orchard-v6` (recorded for proposed regressions only) |
| Ruleset | The single shipped ruleset (README: no `--ruleset` flag) |
| Opening scenario | Standard opening state via `createRun`/`buildStartingState`; orchard block established in-year via `establish_perennial_block` |
| Horizon | 365 days / one crop year |
| Bearing status recorded | New apple/grape/peach/cherry blocks: years-to-bearing 4/3/3/5 at establishment; strawberry: 1 (provisional) |

## Stage documents (prompt §3, one per stage, each with evidence matrix)

1. [01-contract.md](01-contract.md) — offers, reserved colonies, booking fee.
2. [02-placement.md](02-placement.md) — `rentedHivesForField`, placement factor.
3. [03-bloom-overlap.md](03-bloom-overlap.md) — `pollinationSensitivity`/`pollinationFactor` vs block bloom.
4. [04-spray-breach.md](04-spray-breach.md) — `contractBloomSpray` → standing/fee/grade.
5. [05-settlement.md](05-settlement.md) — fruit lot grading, apiary fee, NAV once.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): F106-03 (High),
F106-01/F106-02/F106-04 (Medium). F106-01 and F106-02 are the prompt's
still-open items, re-confirmed at current symbol owners; resolved items
(booking-fee/contract seams live, graded-lot NAV single authority at
`computeNav`) were **not** re-reported as open.

## Method and evidence

[verification.md](verification.md) records the §1 inventory (57 direct
`lat.md/*.md` files; four map files named in the prompt are absent), the
trace chain `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas →
availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool →
handler → engine → Night → observation → ledger/NAV → invariants`, and the
grep/symbol checks. Prior audit folders were not used to establish status.
