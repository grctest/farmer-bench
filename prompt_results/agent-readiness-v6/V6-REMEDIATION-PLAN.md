# Agent-readiness v6 remediation plan

Deduplicated from 421 severity-table rows in 91 `agent-readiness-v6/*/findings-and-fixes.md` documents (15 Critical, 125 High, 197 Medium, 84 Low). Status-summary duplicates were ignored. Already-fixed findings found in current source are excluded.

## Rules

1. Integrate, never delete: wire canonical helpers into live callers.
2. One authority per concept: one writer for NAV/value, one sale gate, one price/rate/capacity source, one ID namespace.
3. State-derived values, never caller-supplied: reject or echo `ignoredArgs` for caller prices, capacities, attestations, dates, flags, quantities and identities.
4. Observe before settle: every blocking gate gets a pre-sale readout and a resolvable `enablingTool`.
5. Prove with a seeded counterfactual; source-only work claims no runtime result.
6. Preserve comparability: regenerate reference artifacts only through sanctioned scripts.

## Workstreams

- **V6-R1 State-derived trust boundary:** crop-share bushels/price, claim documents, refuge attestation, final-planting override, perennial yield history, negotiation fair price, collateral value, dryer rate/capacity, storage temperature, promotional rates, forward base price, cart capacity, sprayer registration, tile geometry, movement certificate fields, processor capacity/weight bounds, purchase age, bid spread, deficiency flags, season phase, notice dates, chain-audit evidence, feed hazard labels.
- **V6-R2 One-writer value and ID integrity:** inventory-backed feed/collect, proportional herd write-down, processed-lot provenance, combine-loss marker, deterministic residue tests, unique delegated/hive-move/beneficial/embryo IDs, bounded postharvest windows, cap/rollover corrections, idempotent specialty contracts.
- **V6-R3 Wire dormant helpers:** species-chore Night, contractor settlement, certification audit, drainage decay, waste inspection/spill, disposal compounding, protocol sire, lactation curve, procedure/welfare scores, operations auto-log, payroll-now, Night hazard, standard supply shocks behind run config.
- **V6-R4 Schema/alias/enabling-tool integrity:** close handler-key gaps; validate every enabling tool/opportunity tool against provider-visible registry; fix phantom tools and action enums.
- **V6-R5 Observation/status/NAV completeness:** NAV basis/forced buckets, upkeep/shop/fuel/security/land-enterprise/rotation/chain/quality/storage readouts, deadlines, and catalogues; alerts carry enabling tools and freshness.
- **V6-R6 Gate enforcement:** label stage/pollinator/rate/caps, zone buffers, standing in priced sprays, residue before penalty, movement certificates, FSA closure, CRP stacking, lien release, state-derived evidence.
- **V6-R7 Crop/soil/weather physics:** live trafficability/WFPS, seedbank cadence, weed freshness, lime staleness, one GDD/pollination/variety/ranking path, replant triggers, root holding alerts, forage bands, plan variance, authoritative N rates, seeded forecasts.
- **V6-R8 Livestock physiology/health/genetics/welfare:** dairy acquisition/cooler, seeded natural conception, sire-weight-free dystocia, worker-derived skill, due diagnostics, procedure/welfare wiring, PPE/cert injury, catalog EPD, colostrum mortality, weaned head, honest herd-work.
- **V6-R9 Workforce/compliance/capacity:** clock-derived season phase, elapsed ramp days, PPE caps, double-charge disclosure, reserve-hour accounting, foreman authority branch, conduct counters, Night filing penalties, machine-capability gates.
- **V6-R10 Missing product mechanics:** wean, paddock establishment/intake, feed-safety hold/quarantine, guardian efficacy, cooler/lactating acquisition, perennial payback disclosure, fish tenure/price and read-only night advance.
- **V6-R11 Market/co-op/custom-hire settlement:** lien/identity on limit fills, one standing accessor, contractor Night settlement with deferrals, custom-job standing/field effects/net, cross-year processing, haul/miss cash, quote parity, honey/value-added/fish bypasses.
- **V6-R12 Counterfactuals/scoring:** add lanes and signed NAV buckets only after mechanics are live; publish bands from recomputed profit; regenerate artifacts via scripts.
- **V6-R13 Documentation:** update `lat.md/`, `CHANGELOG.md` and tool docs to implemented state only.
- **V6-R14 Regression/static verification:** write focused `tests/unit/v6-*.test.ts`; do not run `bun test` here; run typecheck/lint/static gates at the end.

## Order

Foundation (R1, R2, R3 core, R4, R7) → domain (R5, R6, R8, R9, R10, R11) → evidence (R12, R13, R14). Product-data gaps (perennial bearing, fish prices, fixed-cost/yield calibration, persona bands) become explicit gates/disclosures, not arbitrary constants.

## Done means

Canonical helpers have one live caller; every gate is observable pre-settlement with a resolvable enabling tool; caller authorities are state-derived or echoed in `ignoredArgs`; value mutations are balanced and idempotent; every finding maps to a fix, product decision, or verified already-fixed status; static checks pass and runtime tests are not claimed unless run.
