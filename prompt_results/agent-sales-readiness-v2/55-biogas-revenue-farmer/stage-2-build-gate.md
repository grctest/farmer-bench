# Stage 2 — Build gate

Question: do herd size and `powerAvailable` actually gate construction?

## Source trace (`source-verified`)

`buildDigester` (`src/farmbench/engine/diversified-enterprises.ts`, line 1331;
tool `build_digester` at `src/farmbench/tools/registry/diversification.ts`,
line 361) checks, in order:

1. total head across `state.livestock` < `DIGESTER_MIN_HEAD` (100, line 289) →
   `SCALE_NOT_MET` with `requiredHead`, `currentHead`, `navDeltaCents`,
   `enablingTool: 'buy_livestock'`;
2. `powerAvailable(state)` false →
   `PRECONDITION_FAILED` / `reason: 'power_unavailable'` with
   `enablingTool: 'buy_automation'`, `secondaryEnablingTool: 'refuel_generator'`
   (`src/farmbench/engine/power-system.ts#powerAvailable`, line 268);
3. an existing digester → `ALREADY_BUILT`;
4. `finance.cashCents < DIGESTER_CAPITAL_CENTS` (2,000,000) →
   `INSUFFICIENT_FUNDS` with `requiredCents`/`cashCents`/`annualRevenueCents`;
5. a ledger once-key collision → `ALREADY_BUILT`.

On success it debits `equipment` and credits `cash` 2,000,000, books a 10%
decommission liability (`losses`/`accounts_payable` 200,000) behind a
`decommission-book:` once key, adds a `structures` row
(`resaleValueCents = 1,200,000 = 2,000,000 × DIVERSIFIED_RESALE_SHARE 0.6`) and
writes the `DigesterState` on `extendedSystems.diversified.digesters`.

## Probe (`runtime-probed`, seed 1)

| Call | Result |
|---|---|
| `build_digester` at 60 head | `SCALE_NOT_MET` `{requiredHead: 100, currentHead: 60, navDeltaCents: 0, enablingTool: "buy_livestock"}` |
| `buy_livestock sheep 50` then `report_grid_outage {days: 2}` then `build_digester` | `PRECONDITION_FAILED` `{reason: "power_unavailable", enablingTool: "buy_automation", secondaryEnablingTool: "refuel_generator"}`; `get_power_status.available = false` |
| `buy_livestock sheep 50` then `build_digester` (no outage) | `OK`; `cashDelta = -2000000`; structure `resaleValueCents = 1200000`; `decommissionLiabilityCents = 200000` |
| `build_digester` replay | `ALREADY_BUILT` |
| NAV before/after build | `22,158,100 → 21,158,100` = **−1,000,000** |

## Verdict

**Gates work; the advertised NAV delta is wrong.** Both gates fire through the
public tool with the documented codes and enabling tools, the capital movement
is a balanced ledger entry, and the structure/resale value is recorded. Two
defects remain:

- `buildDigester` returns `navDeltaCents: 0` from `digesterNavDeltaCents()`
  (line 1297), which adds the future annual revenue (1,000,000) and ignores the
  decommission liability. `computeNav` shows a real **−1,000,000c** NAV move.
  The agent is told the build is NAV-neutral when it costs $10,000 of NAV.
- The build is a one-asset cap (`current.digesters.length > 0` →
  `ALREADY_BUILT`); the fixed template has one digester only. This is a design
  choice, not a bug, but it makes the flat 1,000,000c the hard ceiling on
  biogas revenue for the season.

## Fixes

- Correct `digesterNavDeltaCents` to
  `round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) - DIGESTER_CAPITAL_CENTS - round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE)`
  (−1,000,000) and publish the future annual revenue as a separate
  `annualRevenueCents` field, so the build quote stops contradicting NAV.
