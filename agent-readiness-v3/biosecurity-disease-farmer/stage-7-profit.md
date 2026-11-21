# Stage 7 — Profit

**Intended behavior.** `lat.md/scoring#NAV and outcomes` makes NAV the single source of truth and the root `README.md` is explicit that the shipped 365-day reference is evidence, not a profitability claim. The persona expects a fixed seed to reward containment and punish gaps through mortality, blocked sales, and indemnity math.

**What works now.**

- Disease and predation have real economic teeth at the mechanics level: an active disease applies `severity * 2` health penalty and `(severity * 0.05)/365` mortality per Night (`src/farmbench/engine/livestock-tick.ts:508-513`), predation kill events append `death` movements and cut head (`src/farmbench/engine/predation.ts#advancePredationNight:438-447`), and an active quarantine genuinely blocks `send_to_processing`/`sell_product` (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate:140-187`).
- A depopulation indemnity settles into `finance.cashCents` and the ledger (Stage 6), and hygiene/control/vaccination costs all post balanced entries through the same ledger (`src/farmbench/engine/predation.ts#pay:137-158`, `src/farmbench/tools/registry/animal-care.ts:245-251`).
- The reference year completes: `docs/reference/scripted-year-baseline.json` reports `outcome: completed` for seeds 1-3 and a 1460-tick year, so the calendar and scoring path run to term.

**What is broken or missing now.**

- There is **no profitability floor** and no clean-herd payoff. Seed 1 ends at `terminalNavCents: 20,951,406` against `openingNavCents: 26,586,000`, i.e. `profitCents: -5,634,594`; seeds 2 and 3 lose 5,100,325 and 4,928,778 cents. A contained herd earns no premium at sale: `sell_product` applies certification/welfare grade adjustments (`src/farmbench/tools/livestock/registry-livestock-sales.ts:343-365`) but no disease-free history term, and `src/farmbench/engine/scoring.ts#computeNav` has no bucket for biosecurity capital or a clean herd. Every prevention action (vaccine 5000 cents, electric fence 35,000 cents, hygiene charge, standstill-blocked sales) is a pure cost, so a profit-seeking agent is penalized for doing the containment work (BIOS-10, still-open; consistent with `lat.md/agent-readiness#Final remediation pass` which leaves profitability calibration open).
- Because natural outbreaks cannot be notified, the only way to realize indemnity is to invent a reportable pathogen; combined with the caller-set indemnity rate, the "containment fails" branch is either unreachable (real outbreak) or trivially profitable (self-reported at 100% indemnity) — neither is the intended risk/reward (BIOS-2, BIOS-4).
- `cull_livestock` lets a quarantined herd be liquidated at full cull value rather than being blocked, so a gap in containment is not punished through that sale path (BIOS-3).

**Exact fixes.**

1. Add a priced clean-herd signal: a sale premium or NAV credit keyed on an outbreak-free `herd` history (e.g. no `disease` record and full `vaccinations` coverage for the year), implemented in `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` settlement and `src/farmbench/engine/scoring.ts#computeDetailedNav`. This requires a product/economic decision, not an arbitrary constant.
2. Calibrate fixed costs/yields so a well-managed season can clear a positive floor across fixed seeds; publish the reference baseline for the containment persona rather than only the scripted crop/layer driver.
3. Close BIOS-2/3/4 first: once real outbreaks can be notified and blocked at every sale path, and indemnity uses the policy rate, recompute the seed-1 baseline to see whether containment changes the outcome at all.
