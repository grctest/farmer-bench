# Identity-preserved settlement audit

**Entity:** identity-preserved (IP) specialty lot settlement in FarmBench.
**Lens:** conforming IP lots earn a capped premium; failed lots are discounted or rejected; identity gates fail closed.
**Fixed evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour **not re-probed** (harness not authorized in this audit).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged; the premium loop is still live and gated, the failed-lot downside is still unreachable outside canola feed diversion, and the enhancement pass found two further observation/outlet defects.)

### Enhancement pass

Re-verified against current `src/farmbench` (no runtime probe): 5 findings confirmed (F-25-1..F-25-5, locations re-checked), 0 corrected, 0 invalidated, 4 new findings (NEW-01..NEW-04, one of them a conditional unit-mismatch in the canola diversion). See [findings-and-fixes.md](./findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** the *central* suspected seam is **not** dead. `identityPreservedSettlementCents` consumes `passedSpec`, which is `gates.allMet`, and `ipPremiumCents` is called from inside it (`src/farmbench/engine/specialty-contracts.ts:361-380`). `specialtyIdentityGates` is a real AND gate (`:1200-1267`) and a failed gate hard-rejects the settlement with `IDENTITY_GATES_FAILED` (`src/farmbench/tools/registry/markets-specialty.ts:1163-1233`). Caller price marks are ignored and the engine quote is used (`:1258-1327`). The premium cap is enforced in the cash figure (`:1352-1357`, cap `500` at `src/farmbench/engine/market-sale-paths.ts:715`).
- **Economic result:** the *premium* is real cash (`postSpecialtySettlement` posts `cash`/`crop_sales`, `markets-specialty.ts:1782-1804`), but the documented **failed-lot discount path is unreachable** for almost every programme (only `canola_oil` feed diversion reaches `failedLotPriceCents`), the **refuge gate is not required by any published programme**, and the observation surface does not show gate/sample status before sale. So downside price discovery and pre-sale orientation are incomplete.

## Documents

| File | Content |
|---|---|
| [stage-1-2-orientation-and-tools.md](./stage-1-2-orientation-and-tools.md) | Stages 1–2: observation orientation, tool exposure |
| [stage-3-4-gates-and-premium.md](./stage-3-4-gates-and-premium.md) | Stages 3–4: identity gates, premium and cap |
| [stage-5-6-failed-lot-and-gate-independence.md](./stage-5-6-failed-lot-and-gate-independence.md) | Stages 5–6: failed lot, per-gate independence |
| [stage-7-8-settlement-and-evidence.md](./stage-7-8-settlement-and-evidence.md) | Stages 7–8: settlement path, 365-day evidence |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | What was verified, what was not, queries, evidence classes |
