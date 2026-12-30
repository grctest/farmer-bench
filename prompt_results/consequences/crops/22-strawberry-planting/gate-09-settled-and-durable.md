# Gate 9 — Settled and durable

**Verdict: Pass (source-verified).** Every ledger line posts once with idempotency enforced by the block/field stamps and lot removal; replayed or duplicated calls fail closed and cannot double-post.

| Action | Ledger posting | Cash/NAV | Duplicate / retry guard |
|---|---|---|---|
| Establish | debit `equipment`, credit `cash` = `acres × 600,000 × costFactor` | cash −cost; structures +cost → NAV neutral | block-exists guard `PRECONDITION_FAILED`; same-year harvest/removal guard; field occupied guard |
| Prune | debit `labor`, credit `cash` = `acres × 12,000` | cash −cost; NAV −cost (expense) | `lastPruneSeasonStartYear` season guard; insufficient funds refused before posting |
| Thin | debit `labor`, credit `cash` = `acres × 18,000` | cash −cost; NAV −cost | `lastThinYearIndex === yearIndex`; load validated 0–100 |
| Harvest | no ledger posting | inventory +`valueCents` | `lastPerennialHarvestYearIndex`, in-history real row, unique lot id (`DUPLICATE_LOT` → `PRECONDITION_FAILED`) |
| Sell | debit `cash`, credit `crop_sales` = `lot.valueCents` | cash +value; inventory −value; NAV neutral | lot removed → `NO_SUCH_LOT`; lien/refusal gates |
| Dispose | debit `losses`, credit `cash` = 2,500¢ | cash −2,500; inventory −value; NAV down both | lot removed → `NO_SUCH_LOT` |
| Remove | debit `cash`, credit `equipment` = salvage | cash +salvage; structures −resale; NAV approx neutral (or drops if same-year harvest charges salvage) | structure must exist; `lastPerennialRemovalYearIndex`; lien guard |

- **Snapshot / replay:** all state is plain `FarmState` (plus module-augmented `PerennialBlockState` fields), hashed in `canonicalHash`; `parseSnapshotRow` verifies the hash; `assertStateInvariants` (via `invariants-extra.ts` block section) bounds block fields, crop id, training system, established day, crop load 0–100, and `yieldHistory` length ≤ 4 with scores in 0..1.
- **Year rollover:** no settlement path re-posts; the daily `workedHoursToday` reset is a labour system write, not a block reset.
- **No double-post harness fault:** missing structure is rejected as `UNKNOWN_STRUCTURE` before ledger posting; missing block as `NO_PERENNIAL_BLOCK`.

**Evidence:** source-verified.
