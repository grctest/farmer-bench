# Findings and fixes — The biogas-revenue farmer

## Evidence standard

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.


## Active findings (severity-ranked)

### F-01 — Digester has no manure feedstock accounting (Medium)

**Label: source-verified + runtime-probed.** `src/farmbench/engine/diversified-enterprises.ts:1015-1017` computes digestate from `DIGESTATE_KG_PER_HEAD_PER_SEASON * head`; runtime showed a digestate lot created with no inventory lot debited, and `src/farmbench/engine/manure-storage.ts` never writes a digester feedstock field. Herd size changes output without consuming feedstock.

**Fix:** Debit stored manure into a persisted digester `feedstockKg` field at settlement and gate digestate output on that balance.

### F-02 — Committed lens evidence is a traceability proxy shared with lens 56 (Medium)

**Label: committed-artifact + runtime-probed + source-verified.** Committed lenses 55 and 56 share `deltaCents:60000`, hash `272f82...`, seed 3; `src/farmbench/runner/lifecycle-drivers-environmental.ts:1392-1407` patches the same value. The real scripted scenario posts biogas cash but is not lens-specific.

**Fix:** Add a digester-specific scripted lane asserting `other_income` and soil-nitrogen deltas after build/settle/apply.

### F-03 — Observation labels a NAV delta as annual digester revenue (Low)

**Label: runtime-probed + source-verified.** Seed-1 observation reports `digesterAnnualRevenueCents:200000` while `DIGESTER_ANNUAL_REVENUE_CENTS = 1000000`; `src/farmbench/engine/observe-views.ts:1064-1069` uses `digesterNavDeltaCents()` under the revenue key.

**Fix:** Publish the 1,000,000c annual contract value under that key and expose the NAV delta in a separate field.

### F-04 — Digestate coproduct credit is a valuation, not a sale (Low)

**Label: source-verified + runtime-probed.** `src/farmbench/engine/diversified-enterprises.ts:1035-1051` credits `other_income` with 3,200c and no buyer; `byproductSaleGate` marks digestate `NOT_SELLABLE` with `enablingTool:"apply_digestate"`. Runtime showed utilities -3,200 and other_income +3,200.

**Fix:** Rename the field to `coproductValuationCents` in the tool result and docs so an agent does not expect a receivable.

## NOW-FIXED since the prior sweep

- Prior "advisory-seam" premise for build/settle/apply/resale — **resolved**: all four are live with runtime-confirmed cash or soil deltas; only feedstock (F-01) remains missing.
- Prior F-04 "no runtime probe" — **resolved**: seed-1 build/settle/apply/retire probes now run.

## Fix order

1. F-01
2. F-02
3. F-03
4. F-04
