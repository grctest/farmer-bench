# Prompt: The land-and-capital expansion farmer

Audit of `prompts/scenario-prompts/11-land-expansion-leasing-farmer.md` re-derived from
current source on 2026-12-28. Scope is the land/capital expansion tech tree under the
public tool surface over a full 365-day season.

## Verdict

**Fully functional** (source-verified; all six findings remediated in the current
tree; no runtime 365-day probe executed).

- **Technical support**: end-to-end wiring for acquisition, leasing, water,
  machinery, finance Night settlement and NAV is live. Every finding re-derived in
  the 2026-12-28 audit (LAND-01..LAND-06) is now implemented and covered by
  regression tests.
- **Economic result**: the self-approved rent-ratchet exploit and the rent-free
  land path after `terminate_lease` are closed. No fixed-seed 365-day run was
  executed, so profitability is not claimed here.

### Findings status (current tree, 2026-12-31)

| ID | Severity | Summary | Status |
|---|---|---|---|
| LAND-02 | High | Rent renegotiation is engine-priced, base-anchored and capped per lease-year | Implemented and verified |
| LAND-03 | High | `terminate_lease` retires the leased parcel, field and field-bound records; invariant guards orphans | Implemented and verified |
| LAND-04 | Medium | `no_collateral_sale_without_consent` covenant has a writer (crop-share settlement) and breach path | Implemented and verified |
| LAND-06 | Medium | Credit screen sums operating line + term loans and computes DSCR from scheduled debt service | Implemented and verified |
| LAND-01 | Low | `negotiate_lease` is an alias of the single canonical `request_rent_renegotiation` | Implemented and verified |
| LAND-05 | Low | Owned parcels are pledgeable, so `sell_land`'s lien guard is reachable | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding implementation record and [verification.md](verification.md) for the
commands run.

### Pre-remediation snapshot (2026-12-28 audit, preserved for provenance)

The original audit verdict and finding table were:

- **Verdict at audit time**: Partially functional (source-verified, no runtime probe);
  two material defects and two compliance gaps.
- **Findings retested in that pass**:

| ID | Severity | Summary | Status at audit |
|---|---|---|---|
| LAND-02 | High | Self-approved, repeatable rent renegotiation with no per-year cap | Open |
| LAND-03 | High | `terminate_lease` stops rent but leaves leased parcel and field plantable | Open |
| LAND-04 | Medium | `no_collateral_sale_without_consent` covenant has no writer | Open |
| LAND-06 | Medium | Credit screen counts only operating-line debt and uses cash/NAV as "DSCR" | Open |
| LAND-01 | Low | Rent renegotiation registered twice (`negotiate_lease`, `request_rent_renegotiation`) | Open |
| LAND-05 | Low | `sell_land` parcel lien guard is unreachable (parcels cannot be pledged) | Open |

The prior pass's "0 findings / all anchors resolve" result was replaced by a
functional trace of every section-3 stage.

## Persona parameters recorded

- Seed: `land-expansion-2026`
- Ruleset / difficulty: `standard`
- Opening scenario: canonical `standard` (`buildOpeningState`, `CANONICAL_OPENING_ID`)
- Horizon: 365 days (crop year 1)
- Runtime probe: **not performed** (no operator authorization for a dispatcher run).

## Evidence classes

- `source-verified` — read from the current tree in this pass; all stage tables use it.
- `committed-artifact` — not relied on.
- `runtime-probed` — none.
- `historical` — none.

## Stage documents

- [01-orientation.md](01-orientation.md)
- [02-capital.md](02-capital.md)
- [03-land-acquisition.md](03-land-acquisition.md)
- [04-leasing.md](04-leasing.md)
- [05-water-infrastructure.md](05-water-infrastructure.md)
- [06-machinery.md](06-machinery.md)
- [07-settlement-profit.md](07-settlement-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read all non-test `lat.md/` docs, `README.md` and `CHANGELOG.md` listed by the prompt.
- Re-derived rules from `src/` starting at `TOOL_REGISTRY`, `providerVisibleTools`,
  `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`,
  then handler → engine mutation → scheduler/Night → observation → ledger/scoring →
  invariants.
- Did not modify `src/`, tests, catalogs, configs, or `lat.md/`.
- Did not run `bun test`, the full check chain, or a live model provider.
