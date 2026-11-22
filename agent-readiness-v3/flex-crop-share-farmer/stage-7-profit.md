# Stage 7 — Profit (does sharp term selection and timely notice pay?)

## Intended behavior

A well-leased operation should clear a profit across a 365-day season: sharp terms (cycle-flex, timely notice, negotiated rent) should lower rent or avoid lost ground, while missed deadlines should cost through rent or renewal on worse terms. `lat.md/scoring#NAV and outcomes` makes `scoreFarmRun` the single source of truth with both holding and liquidation bases; `lat.md/finance#Obligations, tax, and bankruptcy` and `lat.md/land-water#Leases` feed rent and obligations into that score; the root `README.md` is candid that the shipped result is not a proven profitable benchmark.

## What works now

- The outcome machinery is real: NAV scoring, both bases, bankruptcy gate and terminal settlement are wired (`src/farmbench/engine/scoring.ts#scoreFarmRun`), and tenant NAV correctly carries unpaid contracted fixed/grazing rent (`scoring.ts:580-617`). A missed rent payment feeds `paymentShortfallCents` and a `lease_rent` failure candidate (`src/farmbench/engine/finance/obligations-night.ts:295-304`), so distress is not invisible.
- Timely notice and standing have a small economic channel: `renewLeasesOnNoticeDay` adjusts landlord reputation and `leaseRenewalTerms` discounts rent for score above 50 (`src/farmbench/engine/lease-engine.ts:469-499`, `:1042-1060`); `request_rent_renegotiation` and `negotiate_lease` can cut an accepted rent (P9). The mechanism by which "good terms" pay therefore exists in principle.
- The full 365-day clock runs cleanly with leases active: seed 1 advanced to day 365 with notices, rent and share settlements posting and no terminal crash (P7).

## What is broken / missing now

1. **No fixed-seed 365-day year is profitable (F12, Blocker, still-open).** `docs/reference/scripted-year-baseline.json` records seeds 1/2/3 at 26,586,000¢ → 20,951,406¢ / 21,485,675¢ / 21,657,222¢, i.e. −5,634,594¢ / −5,100,325¢ / −4,928,778¢, all `profitable:false`. The persona's term choices cannot move a 40-acre lease-only year above water because per-acre gross, yields, and fixed household/rent costs need external calibration. Root `README.md:3-7` already states the scripted driver is not reliably profitable and crop yield/quality factors are partial and uncalibrated.
2. **No profitability floor is enforced.** `scripts/check-reference-year.ts:40-50` verifies recorded opening/terminal NAVs, profit cents and harvested-lot counts against a fresh run, but has no `profitCents > 0` gate. A regression that kept the benchmark unprofitable would still pass.
3. **There is no lease-terms strategy driver.** `src/farmbench/runner/lifecycle-drivers.ts:144-148` describes `tenant_farmer` as a "leased-land coverage probe", and `:671-679` runs it with a single read-only `get_financial_report` call each day. It never signs a lease, gives notice, settles a share, or renegotiates. There is no reproducible seed-1 "terms tactician" year to measure whether the strategy works.
4. **The economics that would reward term selection are partly unreachable.** Trigger-flex (F3), improvement compensation (F9) and a meaningful renewal window (F6) are all dead or out-of-season, so even the small standing/rent levers cannot be fully exercised. Phantom payables (F5) distort the cash picture an agent optimizes against.
5. **Design-doc drift (F15, NEW, Low).** `lat.md/validity-evidence.md:11` says the shipped script "is profitable on one of the three seeds" and, in the same paragraph, "unprofitable on all three seeds". The baseline shows the latter; the stale clause should be removed.

## Exact fixes

- **F12:** calibrate per-acre gross revenue, realized yield and fixed household/rent costs from external benchmark data (a local arbitrary constant would not be a valid fix), then regenerate `docs/reference/scripted-year-baseline.json` and add a `profitCents > 0` floor to `scripts/check-reference-year.ts` with an Unreleased `CHANGELOG.md` comparability note if golden files change.
- Replace the `tenant_farmer` coverage probe (`lifecycle-drivers.ts:671-679`) with a real day loop that creates fixed/flex/crop-share leases, schedules share settlements, files notice before day 185, and renegotiates within the cycle band; publish its seed-1 profit alongside the generic baseline.
- Make the term levers reachable first: F3 (trigger-flex schema), F6 (in-season renewal notice) and F9 (improvement compensation) so a "sharp terms" run differs measurably from a naive one.
- **F15:** delete the contradictory profitability clause in `lat.md/validity-evidence.md:11`, keep the baseline scoped as reproducibility evidence, and run `lat check`.
