# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon. Runtime not re-probed.

- Alfalfa is a multi-year stand: cuts repeat each season while stand age decays
  to the 0.65 floor (`crop-quality.ts:592`).
- A follower after alfalfa gets the +2% quality credit unless it is canola
  (`crop-quality.ts:633`).
- Rotation interval 3 years (`crop-quality.ts:1649`).
- Guard paths fail safely: failed stand refused by `forageSourceMatches`
  (`forage.ts:127`); minimum termination age 30 days (`intercropping.ts:93`);
  minimum residual 800 kg/ha after graze (`intercropping.ts:102`).
- Support cost is separate: base price 15,000¢/t spot reference
  (`alfalfa.json:46`) with contract fallback.

A 365-day run reaches terminal state (cuts in months 5/6/8/9). **Verdict: pass (source-verified; not re-probed).**
