# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Design intent

- `lat.md/simulation.md#Phase clock` - 365 days x 4 phases = 1,460 ticks, night is non-interactive.
- `lat.md/scoring.md#NAV and counterfactual evidence` - 120 published lens pairs are committed in `docs/reference/scripted-year-baseline.json` on seed 3; each lens passes only when careful NAV/cash minus control is strictly positive.
- `lat.md/season-workflows.md#Planning` - a season is 365 days.

## Evidence gathered

### A. Fixed-seed dispatcher probes (seed 1, public tool surface)

| Step | Cash (c) | NAV (c) |
|---|---|---|
| Opening | 10,000,000 | 22,511,000 |
| buy 40 layers (head 60 -> 100) | 9,985,604 | 22,511,000 |
| `build_digester` | 7,985,604 | 21,511,000 (**-1,000,000**) |
| `settle_biogas_revenue` | 8,982,604 (+997,000) | 22,510,000 (+999,000) |
| `apply_digestate` F-001 | 8,982,604 | 22,512,952 (soil N 95 -> 98) |
| `retire_enterprise` digester | 9,982,604 (+1,000,000) | 22,512,952 (+0) |

The value is real: balanced ledger entries move cash, inventory, structures, accounts payable and soil state. It is not a notice.

### B. Zero-herd probe (seed 1)

With `livestock: []` and the digester still installed, `settle_biogas_revenue` returns `OK`, `feedstockHead: 0`, `digestateKg: 1`, cash +999,997. The annual payment does not depend on the herd that the build gate required.

### C. Committed persona artifact

`docs/reference/scripted-year-baseline.json:1393-1409` records lens `55-biogas-revenue-farmer` (seed 3) with `deltaCents: 60000`, `pass: true`, and careful/control hashes `fdedd054...`/`4cdabc91...` - **identical to lens `56-ecosystem-credit-sale-farmer`**. The lens is `verificationLens('55-biogas-revenue-farmer', 'sales', 'verification.traceabilityCreditCents', 60_000, 0, ['digesting','undigested'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1480-1487`, transform at `:649-666`). It measures a traceability-credit NAV delta, not the digester.

### D. Scripted scenario

`src/farmbench/runner/scripted.ts:883-903` (`energy_biogas_ecosystem_credits`) sets a herd to >= 120 head, then calls `settle_ecosystem_credits`, `build_digester` and `settle_biogas_revenue`. Its only caller is `runSalesMechanicScenario` (`scripted.ts:936`), which has no production caller in `src` (it is exported for tests). No committed result artifact records its output.

## Verdict

**The mechanic is real, but the persona's evidence chain is a proxy.** Fixed-seed probes show cash, NAV, payable and soil effects actually landing, so the mechanic is not cosmetic. However, no fixed-seed 365-day artifact isolates biogas: the only committed "biogas" counterfactual is a traceability lens that is byte-identical in its hashes to the ecosystem-credit lens, and the one scripted biogas scenario is test-only and unrecorded.

## What is broken or missing

- Persona lens 55 does not exercise `build_digester`, `settle_biogas_revenue` or `apply_digestate` (BR-07).
- No observation deadline or settlement reminder exists for the annual payment (stage 1).
- The settlement is ungated by herd and power after construction (BR-01).
- The settlement reports gross rather than net cash (BR-05).
- A full 365-day fixed-seed season was not run in this audit (operator compute restriction); the substitutes above are the seed-1 dispatcher probes and the committed artifacts.

## Fix

- Rewrite lens 55's transform to build a digester (with a qualifying herd and power) and settle it, with a `nav` or `cash` metric; commit the regenerated reference artifact.
- Add the `energy_biogas_ecosystem_credits` scenario output to a committed reference artifact so a fixed-seed biogas settlement is auditable without tests.
- Re-run `bun run farmbench smoke --seed 1` or `bun run reference:check` when compute allows to confirm the 365-day picture end to end.
