# Sprayer-hygiene farmer audit (agent-readiness v6)

Source-first audit of the spray-hygiene / chemical-steward tech tree in
`/workspace/farmer-bench`. Prompt: `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`.

## Fixed evidence setup

- `seed`: 42
- `rulesetId`: current ruleset (standard label policy unless a run config sets `strict`)
- opening scenario: `standard diversified farm`
- horizon: 365 days
- runtime: **not re-probed** (no operator authorization for a dispatcher probe; no
  `bun test`, no check chain, no model provider, no `lat` CLI in this run)

## Overall verdict

**Partially functional.**

- Technical support: the registration, changeover, rinsate, label-gate, drift and
  observation seams exist and are wired into real handlers and Night/ledger paths.
  Several hygiene sub-loops are incomplete or leak (see findings).
- Economic result: **not established.** No runtime probe was authorized, so neither
  profitability nor loss for this persona is claimed. Source arithmetic shows the
  hygiene costs are real (cleanout 4000c, rinsate 1500c, illegal fine 25000c) but the
  storage/efficacy path is not tied to actual sprayed inventory, so the clean-equipment
  premium cannot be shown to pay back from source alone.

## Stage index

| Stage | File | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Registration and loads | [stage-2-registration.md](stage-2-registration.md) | Partially functional |
| 3 Changeover | [stage-3-changeover.md](stage-3-changeover.md) | Partially functional |
| 4 Rinsate | [stage-4-rinsate.md](stage-4-rinsate.md) | Functional (source) |
| 5 Pollinators and storage | [stage-5-pollinators-storage.md](stage-5-pollinators-storage.md) | Partially functional |
| 6 Label gates | [stage-6-label-gates.md](stage-6-label-gates.md) | Functional (source) |
| 7 Standing | [stage-7-standing.md](stage-7-standing.md) | Partially functional |
| 8 Profit | [stage-8-profit.md](stage-8-profit.md) | Not verifiable (economics) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 3 High, 4 Medium, 1 Low.
Verification: [verification.md](verification.md).

## Finding summary by severity

- Critical: 0
- High: 3 (H-36-1, H-36-2, H-36-3)
- Medium: 4 (M-36-3, M-36-4, M-36-5, NEW-01)
- Low: 1 (L-36-6)

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged). Re-verified against current source: 7 findings
confirmed, 0 corrected, 0 invalidated, 1 new (`NEW-01` storage records are
append-only, so expiry damage and the 24-record cap are permanent). Runtime
remains **not re-probed**.
