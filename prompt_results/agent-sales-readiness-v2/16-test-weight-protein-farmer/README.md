# Test-weight / protein farmer readiness audit

Sales-readiness audit of the quality-band chain: can an AI agent manage nitrogen toward a protein target, read test weight and protein at harvest, and see both bands change the price it is paid?

**Method:** source-only trace of `src/farmbench/**` and the non-test `lat.md` docs, per the rerun rules. No dispatcher or model probes; runtime outcomes are marked *not re-probed*, and every finding cites a file/symbol pair with its live-caller chain.

**Verdict:** READY WITH DEFECTS. Protein from the N program does land on the lot and drives the malting/feed grade and premium, but `harvestGrade` ignores protein entirely, there is no protein-band pricing for wheat or other crops, and the malting premium is only paid on the elevator/specialty settlement paths, not plain spot sales.

## Index

| Stage | Document | Result |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Works: test weight, protein and quotes visible per lot |
| 2 | [02-yield-and-protein-setup.md](02-yield-and-protein-setup.md) | Works: yield potential, quality applied downstream |
| 3 | [03-nitrogen-to-protein.md](03-nitrogen-to-protein.md) | Works: N program stored and carried to the lot |
| 4 | [04-grade-formation.md](04-grade-formation.md) | Partial: `harvestGrade` uses test weight but not protein |
| 5 | [05-malting-band.md](05-malting-band.md) | Works with defect: premium only on some outlets |
| 6 | [06-public-sale.md](06-public-sale.md) | Works: engine quote authoritative |
| 7 | [07-band-discrimination.md](07-band-discrimination.md) | Works: the malting/feed gap is real (analysis only) |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Works: cash, ticket, standing |

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| High | 0 | - |
| Medium | 2 | F-16-01, F-16-02 |
| Low | 3 | F-16-03, F-16-04, F-16-05 |

Detail and fixes: [findings-and-fixes.md](findings-and-fixes.md). Non-probe notes: [verification.md](verification.md).
