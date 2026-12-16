# Test weight and protein — agent-readiness audit

Lens: test weight and protein bands move price, and nitrogen-derived protein
must reach settlement. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Test weight drives `harvestGrade` and therefore the
canonical grade discount; nitrogen-derived protein is computed at harvest, stored on the lot, and priced both as a feed discount and through malting
contract settlement. Gaps: `harvestGrade` does not consume protein at all, and a
malting `valueFactor` above 1 cannot raise a spot quote (the lot value is a
cost-basis cap), so the malting premium is contract-only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Test weight, protein and the price schedule are readable. |
| 2 | Yield and protein setup | [02-yield-and-protein-setup.md](02-yield-and-protein-setup.md) | Yield potential is quality-blind; quality folds in at harvest. |
| 3 | Nitrogen to protein | [03-nitrogen-to-protein.md](03-nitrogen-to-protein.md) | N program → protein, stamped on the lot. |
| 4 | Grade formation | [04-grade-formation.md](04-grade-formation.md) | `harvestGrade` reads test weight, not protein. |
| 5 | Malting band | [05-malting-band.md](05-malting-band.md) | Malting accepted pays via contract; spot caps at quote. |
| 6 | Public sale | [06-public-sale.md](06-public-sale.md) | `sell_spot` settles the engine quote. |
| 7 | Band discrimination | [07-band-discrimination.md](07-band-discrimination.md) | Feed discount is real; premium band needs a contract. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash effects real; no committed band probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
