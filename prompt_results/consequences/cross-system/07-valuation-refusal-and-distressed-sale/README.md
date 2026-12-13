# Consequence audit 07 — valuation, refusal and distressed sale

Scope: buyer-side valuation and refusal across every outlet, plus distressed settlement. Chain under test: a degraded or encumbered asset or lot meets a buyer gate, is refused/downgraded/discounted, and settles at distressed value instead of escaping through a weaker outlet.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` — the sole resolved ruleset in this tree (`src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves it; there is no `--ruleset` flag). The prompt's "standard" label is read as the default opening scenario, not a second ruleset. |
| Opening scenario | `CANONICAL_OPENING_ID` = `standard` (`src/farmbench/engine/state/opening-scenarios.ts`) |
| Observability / detail | `full`; livestock detail requested `herd`, engine default `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and standing claims |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes used below: **source-verified** (read in current source), **committed-artifact** (checked-in JSON/docs), **historical** (prior reports, leads only). No **runtime-probed** claims exist in this audit.

## Overall verdict

**Partially functional.**

- Technical support: the core valuation and refusal machinery is live and shared across most outlets (grade table, lower-of-book-and-quote settlement, moisture/unit/buyer/lien/withdrawal gates, once-keyed ticket ids, processor slot ledger, forced-liquidation haircuts). Three outlet-parity gaps and one standing double-application are open (findings F07-01..F07-05).
- Economic result: distressed valuation is implemented and cannot be upgraded by year rollover, but the elevator is the only outlet that compounds two reputation multipliers on one sale, and two cash outlets still pay for lots that the shared hold gate refuses elsewhere. Calibration of the haircut table is provisional (published as such), so the magnitude of the distressed discount is supported, not calibrated.

Severity counts: **1 High, 5 Medium, 2 Low**.

## Coverage caveats

- No runtime replay; every chain is derived from source and persisted-state fields named in the gate documents.
- The full 365-day behavioural claims (prices, seeded draws, standing drift) cannot be observed without a dispatcher probe; they are marked "not re-probed" wherever source alone does not prove them.
- Prior runs in this folder were discarded; no historical finding is carried forward unverified. The "Resolved since prior audit" section in `findings-and-fixes.md` therefore records that no prior finding could be re-verified (the previous contents were replaced, not consulted as truth).
- Flows that are pure helpers with no live caller are reported as gaps, never as implemented consequences (see F07-06).

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
