# 25 — Identity-preserved / malting-barley contract grower: audit index

- Prompt: `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`
- Evidence: `seed=not re-probed (source-only audit)`, `rulesetId=single mode (README: former realism_v1 baseline; no --ruleset flag)`, `opening scenario=not re-probed`, `horizon=365 days`
- Runtime: **not re-probed** (no tests/scripts/providers run, per constraints). Claims are labelled **source-verified**, **historical**, or **committed-artifact** only.
- Overall verdict: **Partially functional**
- Technical support: **Partially functional** — sign → file → order → plant → fertilise → harvest → sample/isolate → settle is source-wired through the dispatcher, but refuge, specialty deadlines/Night misses, and alternate-outlet identity parity fail their gates.
- Economic viability: **Not established** — no persona-specific fixed-seed 365-day run exists in the audited source/docs; the published reference year is generic and, per `README.md`, unprofitable on seeds 1–3. Premium arithmetic alone does not prove profit.

## Documents

| Stage (§3) | File | Gate verdict |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partially functional |
| 2 Contracting | `02-contracting.md` | Partially functional |
| 3 Seed | `03-seed.md` | Partially functional (refuge gate fails) |
| 4 Production | `04-production.md` | Fully functional (source-level; runtime not re-probed) |
| 5 Harvest and identity | `05-harvest-and-identity.md` | Partially functional |
| 6 Settlement | `06-settlement.md` | Partially functional |
| 7 Profit | `07-profit.md` | Not verifiable (economics) |
| Findings | `findings-and-fixes.md` | F25-01…F25-06 |
| Verification | `verification.md` | How each claim was checked; latent symbols |

## §1 coverage

Read: `README.md`, `CHANGELOG.md`, and the named `lat.md/` direct files (`compliance-trade.md` §Specialty contracts and identity preservation, `crop-operations.md` §Nutrient uptake and settlement / Quality grading / Valuation and moisture / Harvest losses and field history, `crops.md` §Crop quality and rotation memory / Nutrients and fertilizer, `marketing-channels.md` §Specialty contracts / Forward contracts and collections / Elevator and freight, `events-markets.md` §§Markets and prices, `machinery-labor.md`, `scheduler.md` §§Work orders / Scheduling loop / Carry-over and resume, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md` headings). `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do **not** exist as direct files under `lat.md/` in this checkout (directory listing verified) — treated as absent, not invented. Prior finding F25-01 was re-derived from source (see Findings).

## Headline findings

- **F25-01 (Medium, still open):** `specialtyContractDeadlines` has no caller; signed specialty deliveries never appear in observation deadlines, and the scheduled delivery item carries no quantity so Night `applyDeliveryWindowMisses` skips it.
- **F25-02 (High):** Refuge is attestation-derived and normally waived: no programme publishes `refuge_record`, `refugeOrderGate` voids attested args and reads only pre-existing persisted identity, and the settlement refuge gate activates only if a record happens to carry refuge acres.
- **F25-03 (Medium):** `sell_spot` / `settle_elevator` / `sell_direct` do not enforce `specialtyIdentityGates`; a sampled failed IP lot can exit those outlets without the failed-lot discount (premium cannot be minted there — price is capped at the graded market quote).

Top finding by severity: F25-02 at `src/farmbench/engine/input-market.ts#refugeOrderGate`.
