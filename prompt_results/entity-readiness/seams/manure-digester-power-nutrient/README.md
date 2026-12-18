# Manure → digester → power → nutrient seam audit

- Prompt: `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`
- Analysis frame (recorded, not probed): seed `3`, ruleset `realism_v1` (standard), default opening scenario, 365-day / four-phase horizon. No dispatcher probe was authorized or run; every claim is **source-verified** or **source-derived arithmetic**. Prior-report text is treated as **historical** only.
- Runtime behavior: **not re-probed**. No fixed-seed dispatcher run, `bun test`, check chain or live model call was executed. Committed artifacts are not treated as proof of today's behavior.

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. The four-domain chain is wired end to end through one registry, one handler set and one soil writer: `build_digester` → `settle_biogas_revenue` → digestate inventory lot → `apply_digestate` → `applyNutrients`, with metered `sell_power_export`/`settle_power_export` sharing the lender lien gate. Three High defects remain: the settlement tool publishes gross cash as net, a retire/rebuild path can re-use ids and double-settle in one year, and digestate credits nitrogen only at a field-size-dependent rate.
- **Economic result:** **not established**. No runtime run was executed. The published `digesterNavDeltaCents()` is a one-year helper that now prices decommission liability but equals exactly 0 at the shipped constants and ignores digestate handling cost; only seeds 1–3 are documented as modestly profitable in committed artifacts, and none of that proves this seam.

## Stage index

| # | Stage | Verdict | Document |
|---|------|---------|----------|
| 1 | Feedstock gate | Pass | [stage-1-feedstock-gate.md](stage-1-feedstock-gate.md) |
| 2 | Annual settlement | Partial | [stage-2-annual-settlement.md](stage-2-annual-settlement.md) |
| 3 | Digestate as inventory | Partial | [stage-3-digestate-as-inventory.md](stage-3-digestate-as-inventory.md) |
| 4 | Nutrient hand-off | Partial | [stage-4-nutrient-hand-off.md](stage-4-nutrient-hand-off.md) |
| 5 | Power and lien | Partial | [stage-5-power-and-lien.md](stage-5-power-and-lien.md) |
| 6 | Recovery and year boundary | Partial | [stage-6-recovery-and-year-boundary.md](stage-6-recovery-and-year-boundary.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Trace/symbol verification: [verification.md](verification.md)

## Finding counts

| Severity | Count | Finding ids |
|----------|-------|-------------|
| Critical | 0 | — |
| High | 3 | F-01, F-02, F-03 |
| Medium | 4 | F-04, F-05, F-07, F-09 |
| Low | 2 | F-06, F-08 |

Top findings: **F-01** (gross `revenueCents`/`flatCashCents` readout overstates cash by 3,000c at the 100-head gate), **F-02** (retire + rebuild on a later day reuses the digester/digestate ids and can post a second settlement; the duplicate inventory id is caught by the invariant as a rejection), **F-03** (digestate lot valued as N/P/K but only nitrogen reaches soil, at a kg/ha rate that grows with field acres).
