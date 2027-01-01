# The nav-forced-liquidation-farmer — sales-readiness audit

Audit of `prompts/sales-prompts/28-nav-forced-liquidation-farmer.md` against the
current tree, re-derived 2026-12-29 with source verification and a fixed-seed
(`--seed 1`) dispatcher probe.

## Verdict

**Sales-ready and coherent end-to-end: book value, forced-liquidation haircuts
and realized sale value now agree.**

All findings from the original audit (F1–F7) were implemented and verified on
2026-12-31; per-finding files, symbols and regression evidence are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

- `FORCED_LIQUIDATION_HAIRCUTS` is now read by the sale path:
  `sell_spot`, `sell_direct` and `sell_product` accept `liquidation: true` and
  realize `min(quote, book × haircut)`, so a forced sale reaches the forced NAV
  mark exactly.
- The three public NAV read surfaces (`get_nav_breakdown`,
  `get_insolvency_status`, `get_observation`) and the dispatcher snapshot share
  one `navSnapshot` and publish one holding total for the same state.
- `terminalSettlementPosting` returns balanced entries and the new
  `applyTerminalSettlement` posts them to the ledger and cash on the forced
  basis.
- The per-turn observation publishes `nav` (both bases, haircut gap) and
  `rankability`; `get_insolvency_status` reports the terminal payout and is
  advisory only while solvent.
- Verified ecosystem credits carry par (1.0) in the forced basis, matching
  settlement.

The sections below retain the original pre-implementation audit detail (kept
intact for evidence) and [verification.md](verification.md) records the exact
commands and results from the implementation pass.

## Original audit verdict (pre-implementation)

**Partially live, and not coherent end-to-end: book value, forced-liquidation
haircuts and realized sale value do not agree.** Dual-basis NAV exists, is
observable, and its haircuts are applied inside the scoring fold, but the
haircut table is a hypothetical terminal mark that no sale path reads, and the
three public NAV read surfaces publish three different totals for the same
state.

- **What works.**
  - `computeNav` and `forcedLiquidationNav` share one bucket source
    (`collectRawSums`) and one assembly (`assembleNav`), so for one state the
    forced fold is the holding fold times `FORCED_LIQUIDATION_HAIRCUTS`
    (verified: 40 ac growing stand marks 1,800,000c holding → 1,530,000c
    forced = 0.85×; perennial 8,000,000c → 6,800,000c = 0.85×; whole-state
    22,137,700c → 17,385,550c).
  - `get_nav_breakdown` publishes both bases, per-bucket basis labels and a
    reconciled identity (`balanced: true`, difference 0).
  - `get_observation` carries `navBasis` and `finance.navCents`; `get_season_manifest`
    publishes rankability counts; `RANKABLE_OUTCOMES` is `['completed', 'bankrupt']`.
  - Caller-supplied sale prices are refused: `sell_spot` with
    `priceCentsPerUnit` returns `CALLER_PRICING_IGNORED` with no cash move.
  - Growing and perennial stand marks really enter NAV through
    `growingCropValueCents` / `perennialStandValueCents`, and forced liquidation
    really halves-hairs them (0.85).
  - Ecosystem credits enter NAV through `ecosystemNavCents` and settle to cash
    through `settle_ecosystem_credits`.
- **Broken / missing.**
  1. **HIGH — `FORCED_LIQUIDATION_HAIRCUTS` has no sale-path caller.** Its only
     readers are `assembleNav`/`navCore`/`scoreFarmRun` inside `scoring.ts`. A
     real 100 bu corn sale at book 50,000c realized 45,885c (engine quote), not
     the forced mark of 42,500c. Haircuts are never applied to proceeds.
  2. **HIGH — three public NAV surfaces disagree on the same state.**
     `get_nav_breakdown` reports 22,102,280c, `get_insolvency_status` reports
     22,137,700c, and `get_observation.finance.navCents` reports 22,143,014c
     (a 40,734c spread) because of differing `openingState` and occupancy
     adjustment handling.
  3. **HIGH — `terminalSettlementPosting` never mutates state.** Its
     `ledgerEntries` and `cashAfterCents` are written only to the attempt
     manifest `terminalSettlement` field; nothing in `src/` consumes that
     field, so a forced-liquidation payout never reaches the ledger or cash.
  4. **MEDIUM — `buildObservation` exposes only one NAV number.** No NAV
     components, book buckets, forced basis, haircut gap or rankability are in
     the per-turn observation; the agent must make separate read calls.
  5. **MEDIUM — `get_insolvency_status` is advisory only.** It returns
     `advisoryOnly: true` and forces `payoutCents` to 0 while solvent; it is a
     notice-only readout and its `navCents` uses yet another plain
     `computeNav` that skips the occupancy adjustment.
  6. **MEDIUM — forced ecosystem credit haircut (0.5) contradicts settlement.**
     `settle_ecosystem_credits` pays the full `ecosystemSettlementCents`, so
     the forced basis understates the cash the record actually settles at.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 10 checked, 0 missing |
| Cited source files | 5 checked, 0 missing |
| lat.md references | 3 checked, 0 unresolved |
| Fixed-seed dispatcher probes | 6 runs on `--seed 1` |
| NAV surfaces agree | **no** (3 totals differ by up to 40,734c) |
| Forced haircut applied to sale | **no** (45,885c realized vs 42,500c mark) |
| Forced payout reaches ledger | **no** (manifest only) |

## Evidence classes

- `source-verified` — symbol exists, caller chain traced through `src/`.
- `runtime-probed` — observed in a fixed-seed (`--seed 1`) dispatcher run.

## Report contents

- [01-orientation.md](01-orientation.md) — observation surface and NAV/rankability exposure
- [02-raw-buckets.md](02-raw-buckets.md) — `collectRawSums` bucket inventory
- [03-growing-and-perennial.md](03-growing-and-perennial.md) — growing/perennial value and sale
- [04-ecosystem-value.md](04-ecosystem-value.md) — ecosystem credit NAV and settlement
- [05-forced-liquidation.md](05-forced-liquidation.md) — haircut table and realization gap
- [06-nav-agreement.md](06-nav-agreement.md) — cross-surface NAV consistency
- [07-outcome.md](07-outcome.md) — scoring basis and rankability
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed settlement evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchor and probe verification table
