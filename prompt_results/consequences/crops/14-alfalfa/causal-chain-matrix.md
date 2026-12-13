# Causal-chain matrix — alfalfa

Dynamic field/stand/lot ids come from persisted state and are not invented. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical. Runtime not re-probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (P1/P2) | Seed in window, correct pH, cut on window, bale 14–16% | Perennial stand, 4 cuts/year; US No.1 hay | Storage loss 0.5%/month under roof | None | Stand persists 4 years | Real seed/lime/cut/bale cost | Stand age, cut window, bale moisture | Full grade; contract or 0.8 fallback | Postings once | SV |
| N1 late seeding | Seed after Sep 10 into cold fall | Establishment factor from population/water (late penalty mis-clocked, AL-1) | Weak stand, winterkill through frost gates | Age/quality into next years | `plantingYear` persists | Reseed | Sowing deadline | Lower yield/grade | Same | SV |
| N2 skipped cut | Omit a mature cutting | Stand stays with GDD/maturity | Bloom-stage quality loss; root reserves | Next cut quality | Stand persists into next year | Cut late at a lower grade | Cut plan status | Lower grade | Same | SV |
| N3 late cut + rain | Cut late and rain on windrow | Delay penalty 0.8%/day past 3; rain penalty 0.25 × share | Grade falls toward sample | Lot → buyer price | Lot persists | Re-condition; divert | Grade status | Lower price | Value reduced | SV |
| N4 wet bale | Bale above 22% | `combustionRiskPct` stamped; sale blocked at severe gate | Nightly combustion draw up to the capped share; rot | Shared hay storage | Lot persists | Dry/re-condition; divert | Bale-moisture status | Refused/discounted everywhere | Loss debit; no mint | SV |
| N5 repeated cutting pressure | Cut across seasons and let age advance | Age factor −8%/year (applied daily and again at harvest, AL-2) | Quality falls; NAV remaining life falls | Follower +2% credit still applies | Stand to year 4 then clears | Terminate and rotate | Stand-age factor | Lower grade | Perennial value amortised | SV (AL-2/3) |
| N6 year boundary | Carry stand decline and a sample lot past day 365 | Nothing reset | Next season inherits stand, history, lot | Next cuts | Persisted until stand-life expiry | None free | Stand status | Lower next-season outcome | No reset/heal | SV |
| N7 re-seed/re-condition | Re-condition bales or terminate and reseed | New lot or new stand; stored loss monotone; stand age resets only by reseeding | Residual damage on old lots | Sale | Old lot persists | Cost of drying/seed | Status | Better only from paid action | Cost once | SV |
| Bypass: relabel | Caller passes a better grade/price | Grade from lot; price bounded by quote | None | None | None | None | ignoredArgs | Same | No mint | SV |
| Cross-entity: follower | Terminate alfalfa then plant follower | +2% legume rotation credit at planting | Higher follower quality | Stand → fieldHistory → follower | Four seasons | None | Rotation warning | Higher revenue | Same | SV |
| Cross-entity: machine misuse | Bind a generic combine instead of the forage cutter | Scope check rejects at binding | None | None | None | Use the correct machine | Error envelope | No harvest | No cost posted on rejection | SV |

## Year-boundary assertions

- Day 365: the alfalfa stand survives unless stand-life expiry; `plantingYear` is unchanged.
- Hay lots, grades, `storageQuality` and receivables persist.
- Not re-probed at runtime.
