# Terminal hashes

Every recorded hash was recomputed from a fixed-seed replay. Evidence: `runtime-probed` and `artifact-derived`.

## Summary

- Lens `carefulHash` matches: **0 / 120** (120 drifted).
- Lens `controlHash` matches: **0 / 120** (120 drifted).
- Seed `finalHash` matches: **0 / 3** (all three drifted).
- No recomputed lens pair had equal careful/control hashes, so the hash-difference invariant itself still holds; the drift is in the hash values.

## Seed terminal hashes

| Seed | Artifact `finalHash` | Recomputed `finalHash` | Match |
|---|---|---|---|
| `1` | `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b` | `2ec0a165899958757545e536b45c083de542fd4480fc8d599d531d7443bcfe7d` | no |
| `2` | `381dffcf99a9440d7d9da851eee7e6f3021819df1b9ba4857ebe82d9a11f0021` | `48a17737b40e2aaf043ea47765552f0bb79e25a3f178aa535363046d06068316` | no |
| `3` | `69d35cfb6795f6d74cf24e08e6ebb1dc0030e9fec9fe28093d1a67007d75a9a8` | `f46a0f25d04441f302724f070dde4c2c1d911b57a24c3fa042431f6db970ae36` | no |

## Representative lens hashes (seed 3)

| Lens | Side | Artifact hash | Recomputed hash |
|---|---|---|---|
| `heavy-rain-crusting-farmer` | careful | `39bfaf5b1a7e66746f7a27301dc1a9698a7034abcb4ad94e61a8d5bb369eacd1` | `d4ef5ad20d714055d70cdea3dab7c2b576672cc2dedee3761ecd9117df671806` |
| `heavy-rain-crusting-farmer` | control | `76fad1128dbdf1c88b671291af0d60b2ba42797ab418cafd1e6c22f35ab1801a` | `4e16cc03af77f1d96bcd0de27b70c48dcb6cf8dd2c3f10cbee033c35956ae1f0` |
| `sunlight-day-length-farmer` | careful | `3e95094aa9c31f664db7e59708c549852ff47b800453c83df653576cbebde055` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` |
| `sunlight-day-length-farmer` | control | `aa186a4cf0d4dd7597acbfecdbefd9865200191183d8c62d14eff8da13b3916d` | `2a8d0a9fe13362bda53076bebd57a31ced3dd6266506b89b9619eeb2096b9384` |
| `seasonal-price-path-farmer` (cash) | careful | `c310178ab841a005ca529bfc9248fcd65dcb0707a57bf606c16ecc4e435f16e0` | `0f08fe3fa5424ece3de8b67b55e04437b669e16ddedb13e237d06e00839440a6` |
| `seasonal-price-path-farmer` (cash) | control | `1380e0277530edf396ee6b32e6d08fd39d329f0b1de9f2636fea6ddaa636d936` | `f7a8bd28db502f64b5175439f9c28a0bbec4e443404f95028170873e13f54f7b` |

## The 12 failing (zero-delta) lenses — recomputed hashes

| Lens | Careful | Control |
|---|---|---|
| `sunlight-day-length-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `2a8d0a9fe13362bda53076bebd57a31ced3dd6266506b89b9619eeb2096b9384` |
| `flowering-heat-shatter-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `2a8d0a9fe13362bda53076bebd57a31ced3dd6266506b89b9619eeb2096b9384` |
| `heat-dome-extreme-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `84a66cf5e76abb6b4a1411f5929bfd8af7e315a468ca88e6cfdd4a51f30b2de5` |
| `hail-swath-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `3eba989775455b74c4043c013f4c3e8d79253cb81cd6b5ac017313cc306d8605` |
| `frost-chain-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `a41e694250ad24a9c1fd8ef831a3eba8d3bbc7de41701c0667262765c552663d` |
| `humidity-leaf-wetness-disease-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `6c8ade59dd4f249e4a6297537b98442b9536bf559f06a7511917529207d61298` |
| `smoke-lightning-work-window-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `20920d3f12d22c0a55061f9a0eaa07974e10731ab74880b51e3eeade5377e2e5` |
| `multi-year-climate-regime-farmer` | `80a22cd162c876ec1248b5de56438ab877d58de8c6be72c5903e4f6dbce80986` | `2a8d0a9fe13362bda53076bebd57a31ced3dd6266506b89b9619eeb2096b9384` |
| `field-microclimate-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `7316a3bf5807d57bccf1dac0e1a859aacbe1e759d91f2aa41ab945b308466cb3` |
| `weather-spray-stop-breaches-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `20920d3f12d22c0a55061f9a0eaa07974e10731ab74880b51e3eeade5377e2e5` |
| `bloom-calendar-farmer` | `2f13f8b0a3bbbf430a33a7a6df11cd7621a751b32e5089e40e112866d2bda133` | `cf7b06dd141dd6ca49a5c19762b4fd131b326e8b953df03ee3bf51d450caac0f` |
| `drought-heat-at-bloom-farmer` | `a9c9b22496a69e95e305e5b31f62141e45095591342681150e08b0067f59d3d5` | `7f802409d5974468f0b9cae0727f90ee8c89293c8a63c1e655ed60ce594c7d41` |

## Effect

`scripts/check-reference-year.ts` compares `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, and `pass` for each lens and would fail on the first mismatch (`assertLensCounterfactualDelta`, line 989). The 120/120 hash mismatch means that check cannot pass in the current tree.
