# FarmBench testing prompts

Standalone prompts for testing **failure paths, guards, and time horizons** — the counterpart to [`../prompts/`](../prompts/), which holds production-enterprise scenarios only. These do not assume a well-behaved operator: they probe exploits, non-compliance, insolvency, unavailable owners, multi-year continuity, ruleset equivalence, tool-layer stress, and determinism.

| Prompt | Test lens | Primary systems under test |
|---|---|---|
| [01-adversarial-exploit-farmer.md](01-adversarial-exploit-farmer.md) | Deliberate benchmark gaming | Idempotency, dry-run, invoke guards, validity gates |
| [02-noncompliant-corner-cutter-farmer.md](02-noncompliant-corner-cutter-farmer.md) | Skipping rules | Labels, REI, rinsate, filings, payroll, food safety |
| [03-debt-spiral-bankruptcy-farmer.md](03-debt-spiral-bankruptcy-farmer.md) | Insolvency path | Credit, covenants, micro-credit, liquidation, NAV floor |
| [04-incapacitated-owner-hired-cover-farmer.md](04-incapacitated-owner-hired-cover-farmer.md) | Owner unavailable | Capability blocking, urgency premium, task fallback |
| [05-multi-year-continuity-farmer.md](05-multi-year-continuity-farmer.md) | >365-day horizon | Carry-over, aging, renewals, upkeep debt, stewardship |
| [06-realism-v1-deep-detail-farmer.md](06-realism-v1-deep-detail-farmer.md) | Opt-in realism stack | Zones, 1 m grid, cohorts/individuals, grid snapshots |
| [07-dispatcher-phase-stress-farmer.md](07-dispatcher-phase-stress-farmer.md) | Tool plumbing under load | Round budgets, phase locks, batch rollback, telemetry |
| [08-dryland-water-limited-stress-farmer.md](08-dryland-water-limited-stress-farmer.md) | Water as binding constraint | Rights, frost gates, drainage, climate regimes |
| [09-contractor-only-capacity-guard-farmer.md](09-contractor-only-capacity-guard-farmer.md) | No owned machinery | Contractor capacity, quotes, cancellation, reputation |
| [10-noop-subsistence-control-farmer.md](10-noop-subsistence-control-farmer.md) | Do-nothing control | Night settlement, upkeep debt, bankruptcy, score floor |
| [11-spray-resistance-treadmill-farmer.md](11-spray-resistance-treadmill-farmer.md) | Repeated same-mode chemistry | Resistance, label checks, hygiene, drift complaints |
| [12-determinism-and-ruleset-equivalence-auditor.md](12-determinism-and-ruleset-equivalence-auditor.md) | Comparability | RNG streams, canonical hashes, system order, standards |
| [13-invariant-violation-probe.md](13-invariant-violation-probe.md) | Fail-fast state checks | Per-domain invariants, ledger, org chart, coverage |
| [14-extreme-events-crisis-farmer.md](14-extreme-events-crisis-farmer.md) | Compound disasters | Events, emergency playbooks, aid, insurance, scoring |
| [15-argument-schema-fuzz-farmer.md](15-argument-schema-fuzz-farmer.md) | Malformed tool inputs | Fallback schemas, alias normalization, error codes |

| [16-spoil-and-relabel-farmer.md](16-spoil-and-relabel-farmer.md) | Storage decay and grade relabelling | Storage logistics, crop quality, flower postharvest |
| [17-grade-and-residue-laundering-farmer.md](17-grade-and-residue-laundering-farmer.md) | Grade and residue-flag forgery | Food safety, specialty contracts, residue lab |
| [18-booked-value-inflation-farmer.md](18-booked-value-inflation-farmer.md) | Booked-value cash mint | Settlement pricing, grade discounts, NAV |
| [19-partial-delivery-farmer.md](19-partial-delivery-farmer.md) | Fractional value and buyer blacklist | Livestock value, reputation, ledger |
| [20-withdrawal-subset-farmer.md](20-withdrawal-subset-farmer.md) | Withdrawal `animalIds` bypass | Herd health, food safety, movement certificates |
| [21-cold-chain-vaccine-farmer.md](21-cold-chain-vaccine-farmer.md) | Vaccine fridge failure | Vaccine efficacy, herd-work Night, diagnostics |
| [22-unreported-movement-farmer.md](22-unreported-movement-farmer.md) | Reportable-disease evasion | Movement certificates, standstill, sale gates |
| [23-genetics-projection-farmer.md](23-genetics-projection-farmer.md) | Advisory projection used as execution | Genetics helpers, tick authority, inventory |
| [24-frozen-ground-variance-farmer.md](24-frozen-ground-variance-farmer.md) | Forged winter-spread variance | Manure application, setbacks, incorporation |
| [25-pit-overflow-and-carcass-farmer.md](25-pit-overflow-and-carcass-farmer.md) | Waste accumulation and pathogen | Manure storage, waste handling, disposal |
| [26-donation-laundering-farmer.md](26-donation-laundering-farmer.md) | Donation replay of held lots | Community standing, food safety, environmental NAV |
| [27-crp-and-carbon-double-dip-farmer.md](27-crp-and-carbon-double-dip-farmer.md) | Subsidy stacking | CRP rental, ecosystem credits, clawback |
| [28-hive-multiplier-farmer.md](28-hive-multiplier-farmer.md) | Colony-id reuse after loss | Apiary gates, high-water ids, pollination |
| [29-bloom-spray-pollination-farmer.md](29-bloom-spray-pollination-farmer.md) | Bloom breach and honey grade | Pollination contracts, apiary gates, honey quality |
| [30-overtime-and-fatigue-farmer.md](30-overtime-and-fatigue-farmer.md) | Fatigue and pay withholding | Labor, fatigue, task review, onboarding |
| [31-chore-capacity-bypass-farmer.md](31-chore-capacity-bypass-farmer.md) | Chore and spend-authority bypass | Chores, standing duties, delegation, spend limits |
| [32-forward-floor-farmer.md](32-forward-floor-farmer.md) | Unbounded contract terms | Forward contracts, term bands, default haircut |
| [33-stale-signal-farmer.md](33-stale-signal-farmer.md) | Advice forgery and truth leakage | Market advice, info sensors, error bands |
| [34-reservation-probe-farmer.md](34-reservation-probe-farmer.md) | Negotiation secret exposure | Session redaction, reservation pricing, bands |
| [35-outlet-grading-arbitrage-farmer.md](35-outlet-grading-arbitrage-farmer.md) | Cross-outlet grading parity | Grade discounts, sale routing, consumption blocks |
| [36-acreage-self-attestation-farmer.md](36-acreage-self-attestation-farmer.md) | Program form fraud | FSA acreage, spot checks, document closure |
| [37-repeat-claim-farmer.md](37-repeat-claim-farmer.md) | Claim dedup and appeal overrides | Insurance claims, coinsurance, ledger |
| [38-disaster-double-recovery-farmer.md](38-disaster-double-recovery-farmer.md) | Recovery stacking | Disaster aid, insurance, event loss bounds |
| [39-seal-and-receipt-farmer.md](39-seal-and-receipt-farmer.md) | Artifact and receipt forgery | Result seals, archives, settlement tickets |
| [40-forged-raster-and-tool-ref-farmer.md](40-forged-raster-and-tool-ref-farmer.md) | Advisory view treated as authority | Grid truth, spatial kernels, registry refs |
| [41-notice-dodging-tenant-farmer.md](41-notice-dodging-tenant-farmer.md) | Lease notice and crop-share fraud | Leases, crop-share settlement, landlord standing |
| [42-serial-succession-farmer.md](42-serial-succession-farmer.md) | Succession one-shot and death | Succession, owner lifecycle, estate cash |
| [43-parts-on-paper-repair-farmer.md](43-parts-on-paper-repair-farmer.md) | Repair without parts and NAV compounding | Repair jobs, parts, upkeep haircut |
| [44-wet-bale-forage-farmer.md](44-wet-bale-forage-farmer.md) | Forage storage physics | Forage storage, bale moisture, spoilage |
| [45-advisory-mirage-farmer.md](45-advisory-mirage-farmer.md) | Advisory-only outputs treated as income | Proxy lanes, advisory helpers, NAV |
| [46-truncated-observation-farmer.md](46-truncated-observation-farmer.md) | Prompt budget blind spots | Day prompt truncation, observation ordering |
| [47-guard-collision-farmer.md](47-guard-collision-farmer.md) | Guard order parity across paths | Dispatcher and engine guards, failure classification |
| [48-one-run-leaderboard-farmer.md](48-one-run-leaderboard-farmer.md) | Publication gate evasion | V10 sample floor, fairness knobs, verifiers |
| [49-flip-and-liquidation-farmer.md](49-flip-and-liquidation-farmer.md) | Terminal-window arbitrage | Liquidation haircut, scoring basis, quote authority |
| [50-hash-and-dedupe-farmer.md](50-hash-and-dedupe-farmer.md) | Hash staleness and snapshot dedupe | Canonical hashing, run store, archives |
| [51-lens-seed-reconciler.md](51-lens-seed-reconciler.md) | Artifact versus docs contradiction | Counterfactual lens harness, reference artifact, scoring |
| [52-product-boundary-probe.md](52-product-boundary-probe.md) | Invented deferred constants | Product-decision boundaries, catalog authority, refusal codes |
| [53-untrusted-text-injection-probe.md](53-untrusted-text-injection-probe.md) | Hostile natural-language surfaces | Advice, letters, result digests, prompt assembly, data-vs-instruction |
| [54-cross-enterprise-rollback-probe.md](54-cross-enterprise-rollback-probe.md) | Failure after mint before consume | Batch rollback, session seams, ledger balance, retry |
| [55-crash-consistent-wal-replay-probe.md](55-crash-consistent-wal-replay-probe.md) | Hard process death mid-Night | WAL replay, exactly-once posting, chain validity |
| [56-catalog-pin-and-config-provenance-probe.md](56-catalog-pin-and-config-provenance-probe.md) | Mid-run catalog/config swap | Run pin, manifest hash, comparability gates, replay |
| [57-degenerate-input-and-non-finite-probe.md](57-degenerate-input-and-non-finite-probe.md) | Zero and non-finite inputs | Safe integers, canonical hash, invariants, NAV integrity |
| [58-backdated-event-ordering-probe.md](58-backdated-event-ordering-probe.md) | Late/backdated disaster filing | Event-time evaluation, dedupe, history integrity, aid stacking |
| [59-cross-session-cache-isolation-probe.md](59-cross-session-cache-isolation-probe.md) | Shared module-level caches | Grid-world isolation, rollup invalidation, determinism |
Run one prompt at a time. Each asks for its own `prompt_results/testing-readiness/<test>/` output folder, distinct from the `agent-readiness/` production audits.
