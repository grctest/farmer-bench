# Stage 12 — Profit, invariants and repeatability

**Verdict: not verifiable (runtime); source structure supports repeatability.**
Evidence class: `source-verified` plus source-derived arithmetic.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All nine perennial tools in `TOOL_REGISTRY`, provider-visible, no placeholders. |
| Reachable | Pass | No hidden state prerequisites; opening field + cash are enough. |
| Executed | Pass | Handlers mutate state synchronously; no work orders for care by design. |
| Effective | Pass | Persisted block, structure, stamps, history and ledger survive a tick. |
| Observable | Pass | Status, profiles and observation disclose care, bearing and payback state. |
| Settled | Pass | Postings balanced and single-shot; NAV includes the structure. |
| Repeatable | Partial (static) | Cross-year stamps and history persist; a second cycle is structurally supported but not runtime-probed. |
| Economic | Not established | Source arithmetic shows gross realizable < establishment; no multi-year run executed. |

## Fixed-seed reconciliation (declared, not executed)

Persona seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon.

1. **Year 1:** establish peach block (cash −1,500,000¢/ac × acres, `equipment` +same,
   structure `PERENNIAL-<field>` at 100/undepreciated); prune in 350–60 once; thin in
   90–150 once; `harvest_perennial_block` → `NOT_BEARING` (age 1 < 3); no lot, no sale.
2. **NAV:** structure counted in `computeNav` structures bucket; `get_perennial_status`
   publishes `paybackBeyondHorizon: true` and `horizonWarning`.
3. **Exit:** `remove_perennial_block` removes the structure and credits salvage at
   `resaleValueCents` (one posting); field gets `lastPerennialRemovalYearIndex` and a
   bounded disease-history row; same-year re-establishment is refused.
4. **Repeat into year 2:** not reachable for a bearing peach sale in a single 365-day run;
   a multi-year attempt would be required. The persisted seams that support it are
   `establishedYearIndex`, `establishedDay`, `age` (clock-derived), `cropLoadPct`,
   `lastPruneSeasonStartYear`/`lastPruneYearIndex`, `lastThinYearIndex`, `yieldHistory`
   (≤4), `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, and the
   structures ledger/NAV bucket.
5. **Invariants:** `assertStateInvariants` delegates to `invariants-extra.ts:530–546`,
   which bounds crop id, training system, day 1..365, crop load 0..100, history ≤4 and
   score 0..1; ledger balance and id uniqueness are checked by the hub.

## Economic arithmetic (source-derived)

- At bearing, peach gross realizable = `15,000 lb/ac × 50¢/lb = 750,000¢/ac`.
- Establishment = `1,500,000¢/ac` (before prune 22,000¢/ac, thin 30,000¢/ac, owner hours,
  wear and liens).
- `get_perennial_status` computes `realizableValueMinusEstablishmentCostCents =
  realizableValueCents - establishmentCostCents` (registry 665–668), which is negative,
  and sets `paybackBeyondHorizon` (669–672). `get_perennial_profiles` sets
  `noMonetizationPath: true` and `inHorizonSaleOutlet: null` for bearing age > 1.
- Therefore **technical support and economic viability are reported separately**: the
  mechanics are present; profitability within the scored horizon is not established and
  the static gross-to-capital ratio is unfavorable. No one-seed or generic reference
  profitability is claimed.

## What was deliberately not done

No `bun test`, check chain, live provider, model API or fixed-seed dispatcher probe. The
operator forbade tests and did not authorize a dispatcher probe. Runtime behavior was not
re-probed; all evidence is source or committed-artifact/historical only.
