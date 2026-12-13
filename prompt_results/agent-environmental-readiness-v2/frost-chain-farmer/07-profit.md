# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward correct frost chaining and punish missed arming, or is the whole chain cosmetic?

## Expected economics from source

- **Planting gate:** avoiding a sow into forecast frost avoids a 0.3-0.65 failed-stand risk; the override path is priced only by that risk warning.
- **Stand kill:** a frost that zeroes the stand destroys the season's yield on that field - the largest single consequence in the chain.
- **Harvest gate:** an override persists a 0.15-0.4 quality risk, applied as a direct factor on the harvested lot - a real price trade against waiting.
- **Arming:** costs 18,000 cents per field-night. As implemented it applies a 15-30% thermal-quality haircut on the *following* day regardless of temperature (FC-02), and misses the protected night (FC-01), so its expected value is negative for a frost-avoiding agent except where it suppresses a kill. A rational agent may under-use it, and the frost-chain persona's central action is therefore mispriced.
- **Buffer:** a protected structure is capital that raises the effective forecast on planting/harvest/kill paths - a genuine but capital-intensive hedge.

## Evidence

- No settled frost-versus-no-frost NAV comparison exists. The `frost-chain-farmer` counterfactual lens (`runner/lifecycle-drivers-environmental.ts`) is a `cropLens` yield proxy, and the `paired-frost-farmer` lane is marked as a proxy (FC-09).
- The committed scripted-year reference is unprofitable on all three seeds, so a frost-planning profit edge is not demonstrated.
- [Not re-probed] No fixed-seed 365-day season was run this audit.

## Verdict

The chain is consequential for a stand kill and harvest grade, but the protection link is mispriced and no evidence shows that correct frost chaining pays over a season. Cosmetic is too strong; demonstrated is too strong the other way.
