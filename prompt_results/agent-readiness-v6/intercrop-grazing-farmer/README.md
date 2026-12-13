# Intercrop-grazing farmer - readiness audit

Persona: a companion-crop integrator whose edge is the second enterprise under the cash crop - clover/vetch/rye companions, grazed with the herd, then terminated for nitrogen and residue.
Prompt: `prompts/scenario-prompts/60-intercrop-grazing-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; crop and livestock domains active.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The companion-herd seam is real and wired: one active companion per field, priced seed, standing forage, rest-limited grazing that credits herd feed and manure and returns N to the field, one-time termination with the published N credit and residue, and agronomic competition for the first 60 days. One core defect is Critical: the grazing cap is written as a per-head-day total but consumed as a per-hectare density, so the feed and manure credited scale with field hectares instead of herd intake - and the feed reserve is counted in NAV.
- Economic result: **not established**. No fixed-seed 365-day run was executed, and the source-derived grazing credit is not a profitability proof.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Planting | [stage-2-planting.md](stage-2-planting.md) | Functional (source-verified) |
| 3 Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Not functional - area-scaled intake mint |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | Functional with a credit-authority split |
| 5 Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Functional with a unit defect |
| 6 Cash-crop interplay | [stage-6-cash-crop.md](stage-6-cash-crop.md) | Functional with a credit-authority split |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 1, High 0, Medium 0, Low 3**.
Method: [verification.md](verification.md).
