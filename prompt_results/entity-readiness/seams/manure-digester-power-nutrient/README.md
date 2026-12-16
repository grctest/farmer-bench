# Manure → digester → power → nutrient seam audit

- Prompt: `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe authorized or run.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the feedstock gate, one-time capital, flat annual settlement, digestate lot, nutrient hand-off and metered-export lien gate are present, but the settlement readout is gross, digestate credits only N at a field-size-dependent rate, and a retire/rebuild cycle can reuse ids and settle twice.

- Technical support: chain is wired end to end with High readout/accounting defects.
- Economic result: not established; `digesterNavDeltaCents` is one-seasonable and ignores digestate costs, and no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Feedstock gate | Pass | [stage-1-feedstock-gate.md](stage-1-feedstock-gate.md) |
| 2 | Annual settlement | Partial | [stage-2-annual-settlement.md](stage-2-annual-settlement.md) |
| 3 | Digestate as inventory | Partial | [stage-3-digestate-as-inventory.md](stage-3-digestate-as-inventory.md) |
| 4 | Nutrient hand-off | Partial | [stage-4-nutrient-hand-off.md](stage-4-nutrient-hand-off.md) |
| 5 | Power and lien | Partial | [stage-5-power-and-lien.md](stage-5-power-and-lien.md) |
| 6 | Recovery and year boundary | Partial | [stage-6-recovery-and-year-boundary.md](stage-6-recovery-and-year-boundary.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)
