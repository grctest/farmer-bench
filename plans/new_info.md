Here is the complete **Priority 1: Agronomy and Crop Calibration** data packet, calibrated specifically for **Story County / Central Iowa (42°N)** using Iowa State University Extension (Ag Decision Maker / PM 1688 / PM 2015 / PM 1714), USDA NASS, and Midwest Regional Nitrogen Rate Guidelines (MRTN).

---

## 1. Phenology, GDD Thresholds, and Operational Windows

Base and upper GDD thresholds ($T_{\text{base}} / T_{\text{upper}}$) use standard modified sine/triangular accumulation:


$$\text{GDD} = \max\left(0, \ \frac{\min(T_{\max}, T_{\text{upper}}) + \max(T_{\min}, T_{\text{base}})}{2} - T_{\text{base}}\right)$$

| Crop | $T_{\text{base}}$ (°C / °F) | $T_{\text{upper}}$ (°C / °F) | Target GDD to Maturity | Plant Window | Harvest Window | Vernalization / Photoperiod |
| --- | --- | --- | --- | --- | --- | --- |
| **Corn (Full Season - 105–112 RM)** | 10.0 / 50.0 | 30.0 / 86.0 | 2,450 – 2,700 | Apr 20 – May 15 | Sep 20 – Nov 10 | N/A (Day-neutral) |
| **Early Corn (90–98 RM)** | 10.0 / 50.0 | 30.0 / 86.0 | 2,100 – 2,300 | Apr 25 – May 25 | Sep 10 – Oct 20 | N/A |
| **Soybean (MG 2.0 – 2.8)** | 10.0 / 50.0 | 30.0 / 86.0 | 2,200 – 2,500 | Apr 25 – May 20 | Sep 25 – Oct 31 | Quantitative short-day (R1 triggered post-solstice) |
| **Grain Sorghum** | 10.0 / 50.0 | 38.0 / 100.0 | 2,200 – 2,400 | May 15 – Jun 10 | Oct 01 – Nov 15 | N/A |
| **Sunflower (Oilseed)** | 6.7 / 44.0 | 38.0 / 100.0 | 2,100 – 2,300 | May 10 – Jun 05 | Sep 25 – Nov 01 | N/A |
| **Canola (Spring)** | 5.0 / 41.0 | 30.0 / 86.0 | 1,500 – 1,750 | Apr 15 – May 10 | Aug 01 – Aug 25 | N/A |
| **Pumpkin (Processing/Jack-o'-lantern)** | 10.0 / 50.0 | 32.0 / 90.0 | 1,800 – 2,100 | May 20 – Jun 15 | Sep 10 – Oct 20 | Warm-season sensitive |
| **Dry Beans (Pinto/Navy)** | 10.0 / 50.0 | 30.0 / 86.0 | 1,600 – 1,800 | May 25 – Jun 15 | Sep 01 – Sep 30 | Day-neutral |
| **Winter Wheat** | 0.0 / 32.0 | 25.0 / 77.0 | 1,800 – 2,100 (Post-vernal) | Sep 25 – Oct 20 | Jul 01 – Jul 20 | **Required:** 4–6 weeks at 0–7°C (32–45°F) |
| **Oats (Spring)** | 4.4 / 40.0 | 29.0 / 84.0 | 1,400 – 1,600 | Apr 01 – Apr 25 | Jul 15 – Aug 05 | N/A |
| **Malting Barley (Spring)** | 4.0 / 39.2 | 28.0 / 82.4 | 1,350 – 1,550 | Apr 05 – Apr 30 | Jul 10 – Jul 30 | N/A |
| **Potato (Russet/Chip)** | 7.2 / 45.0 | 29.0 / 84.0 | 1,700 – 2,000 | Apr 20 – May 15 | Sep 01 – Oct 15 | Tuberization favored by short photoperiods + night temp < 20°C |
| **Sugar Beet** | 4.4 / 40.0 | 30.0 / 86.0 | 2,400 – 2,700 | Apr 15 – May 10 | Sep 25 – Nov 05 | Vegetative root production (Day-neutral) |
| **Alfalfa (Established Stand)** | 5.0 / 41.0 | 30.0 / 86.0 | ~450–550 per cut | Apr 15 – May 10 (Seeding) | 4 cuts: May, Jun, Jul, Sep | Perennial photoperiod dormancy post-frost |
| **Cover Crop Mix (Rye/Radish)** | 0.0 / 32.0 (Rye) | 25.0 / 77.0 | 400 – 800 (Fall biomass) | Aug 25 – Oct 25 | Termination: Apr 01 – May 05 | Winter rye cold-hardy; radish winterkills < -6°C (20°F) |

---

## 2. Yield Distributions and Baseline Economics (Story County, IA Baseline)

Yield data reflects Central Iowa historical distributions (Poor = 10th percentile stress year, Typical = 50th percentile, Strong = 90th percentile). Financials reflect 2024/2025 Story County reference costs and cash bids.

| Crop | Yield Unit | Poor (10th) | Typical (50th) | Strong (90th) | Gate Price ($/unit) | Variable Cost ($/ac) | Fixed Cost (Land/Equip, $/ac) | Quality Premiums / Discounts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Corn** | bu | 135.0 | 205.0 | 240.0 | $4.50 | $485.00 | $350.00 | -$0.05/bu per 1% moisture > 15.0%; -$0.02/lb test wt < 54 lb/bu |
| **Early Corn** | bu | 120.0 | 190.0 | 225.0 | $4.60 | $465.00 | $350.00 | Basis premium early harvest (+ $0.10/bu in early Sep) |
| **Soybean** | bu | 38.0 | 62.0 | 74.0 | $11.20 | $265.00 | $350.00 | -$0.03/bu per 1% moisture > 13.0%; splits/foreign material dockage |
| **Grain Sorghum** | bu | 75.0 | 115.0 | 140.0 | $4.15 | $340.00 | $320.00 | Marketed at 92% corn price baseline |
| **Sunflower** | cwt | 11.0 | 19.0 | 25.0 | $21.50 | $310.00 | $320.00 | +/- 2% price per 1% oil content above/below 40% |
| **Canola** | lb | 1,200 | 2,100 | 2,800 | $0.24 | $285.00 | $320.00 | Moisture dockage > 9.0%; green seed dockage > 2% |
| **Pumpkin** | ton | 10.0 | 18.0 | 25.0 | $140.00 | $1,250.00 | $400.00 | Rejected if cull rate > 15% (rot/blemish/undersize) |
| **Dry Beans** | cwt | 12.0 | 21.0 | 28.0 | $34.00 | $420.00 | $340.00 | Severe discounts for canning/color defect or moisture > 18% |
| **Winter Wheat** | bu | 42.0 | 72.0 | 90.0 | $5.80 | $290.00 | $320.00 | Deoxynivalenol (DON/Vomitoxin) dockage > 2 ppm; test wt < 58 lb/bu |
| **Oats** | bu | 50.0 | 85.0 | 110.0 | $3.60 | $195.00 | $300.00 | Test weight dockage below 36 lb/bu; straw yield bonus +0.8 ton/ac |
| **Malting Barley** | bu | 45.0 | 75.0 | 95.0 | $6.20 | $240.00 | $310.00 | Plump kernels > 80% required; Protein must be **11.0%–13.0%** (rejected to feed @ $3.50 if > 13.5%) |
| **Potato** | cwt | 210 | 380 | 480 | $12.50 | $1,850.00 | $450.00 | Size grade A > 60% required; hollow heart discount; specific gravity > 1.080 |
| **Sugar Beet** | ton | 18.0 | 29.0 | 36.0 | $48.00 | $890.00 | $380.00 | Base price at 16% extractable sugar; +/- $3.50/ton per 1% sugar deviation |
| **Alfalfa** | ton (DM) | 2.5 | 4.8 | 6.2 | $165.00 | $230.00 | $330.00 | Relative Feed Value (RFV): Prime (> 151 RFV) +$30/ton; Utility (< 102 RFV) -$40/ton |
| **Cover Mix** | ton (DM) | 0.5 | 1.4 | 2.5 | $0.00 | $38.00 | $0.00 | Soil health / N credit value only; no direct market sale |

---

## 3. Nutrient Removal, Uptake, and Rotation Dynamics

### A. Crop Removal Factors (per Unit Yield)

* **Corn:** $0.37 \text{ lb } N$, $0.35 \text{ lb } P_2O_5$, $0.25 \text{ lb } K_2O$ per bushel grain.
* **Soybean:** $3.30 \text{ lb } N$, $0.75 \text{ lb } P_2O_5$, $1.20 \text{ lb } K_2O$ per bushel grain. (Note: ~50–65% of N demand is met via *Bradyrhizobium japonicum* biological fixation).
* **Winter Wheat:** $1.15 \text{ lb } N$, $0.50 \text{ lb } P_2O_5$, $0.30 \text{ lb } K_2O$ per bushel grain.
* **Alfalfa:** Harvest removes $55.0 \text{ lb } N$, $12.5 \text{ lb } P_2O_5$, $50.0 \text{ lb } K_2O$ per ton dry matter (N fully fixed from atmosphere when inoculated).

### B. Corn Nitrogen Rate Calibration (ISU MRTN - Central Iowa)

At standard price ratio $N : \text{Corn Price} = 0.10$ ($0.45/\text{lb } N$, $4.50/\text{bu corn}$):

* **Corn Following Soybean (SC):** Recommended Rate = **140 – 155 lb N/acre** (Maximum Return To N [MRTN] point = $148 \text{ lb N/ac}$).
* **Corn Following Corn (CC):** Recommended Rate = **190 – 210 lb N/acre** (MRTN point = $202 \text{ lb N/ac}$).
* **Continuous Corn Penalty:** Yield potential in CC is reduced by **5% to 15%** relative to SC due to residue immobilisation, autotoxicity, and seedling disease pressure, requiring +50 lb N/ac to offset immobilization.

### C. Rotation Credits (Subsequent Year N Adjustments)

* **Preceding Soybean:** $+30 \text{ to } +50 \text{ lb N/acre}$ credit applied to following corn crop.
* **Preceding Alfalfa (Terminated Stand):**
* Good stand (> 4 plants/sq ft): $+100 \text{ to } +140 \text{ lb N/acre}$ credit.
* Fair stand (2–3 plants/sq ft): $+60 \text{ to } +90 \text{ lb N/acre}$ credit.


* **Cover Crop (Cereal Rye):** Immobilizes $20 \text{ to } 40 \text{ lb N/acre}$ in early spring if terminated $< 10 \text{ days}$ prior to corn planting; requires up-front starter N application.

---

## 4. Key Stress and Yield-Response Functions

Yield loss factors ($\text{Yield Multiplier} = \prod (1 - L_i)$) scale based on critical growth stage timing:

### A. Planting Delay Loss (Corn & Soybean - Story County)

* **Corn:** Optimal planting window is **April 20 – May 5**.
* Yield penalty post-May 10: **-0.5% per day**.
* Yield penalty post-May 20: **-1.5% per day**.
* Post-June 1: Switch to early-maturity hybrid (GDD target truncated).


* **Soybean:** Optimal planting window is **April 25 – May 15**.
* Yield penalty post-May 20: **-0.4% per day**.
* Yield penalty post-June 5: **-1.2% per day**.



### B. Water Stress (Evapotranspiration Deficit)

Governed by the FAO-33 yield response formula:


$$\left(1 - \frac{Y}{Y_m}\right) = K_y \left(1 - \frac{\text{ET}_a}{\text{ET}_m}\right)$$

* **Corn:** $K_y = 1.3$ overall. Stage-specific sensitivity multipliers:
* Vegetative (V6–V12): $K_y = 0.4$ (Moderate leaf rolling, height reduction).
* **Silking / Pollination (VT–R1):** $K_y = 1.5$ (Critical stress: 3 consecutive days of $\text{ET}_a / \text{ET}_m < 0.5$ causes silk desiccation and poor kernel set; up to 6–8% yield loss per stress day).
* Grain Fill (R2–R5): $K_y = 0.8$ (Reduced kernel weight).


* **Soybean:** $K_y = 0.85$ overall. Sensitive stage: **R3–R5 (Pod development & seed fill)** where $K_y = 1.1$.

### C. Heat Stress Thresholds

* **Corn Pollination (R1):** Air temperatures $T_{\max} > 35.0^\circ\text{C}$ ($95^\circ\text{F}$) combined with low relative humidity desiccate exposed silks and reduce pollen viability by **5% to 10% per day** above threshold.
* **Soybean Flowering (R1–R2):** Flower abortion increases when daytime temperatures exceed $35^\circ\text{C}$ for $> 3$ consecutive days.

---

## 5. Crop Protection, Pest Thresholds, and Legal Buffer Regulations

### A. Economic Injury Level (EIL) Scouting Thresholds

* **Corn Rootworm (*Diabrotica virgifera*):** $> 0.75$ beetles per plant at silking warrants insecticide or structured trait rotation next season. Continuous corn increases risk 4-fold.
* **Soybean Aphid (*Aphis glycines*):** **250 aphids per plant** on 80% of plants, with populations increasing (R1–R5 stages).
* **Northern Corn Leaf Blight (*Exserohilum turcicum*):** Spray fungicide at VT/R1 if lesions present on ear leaf on $> 50\%$ of plants in high-risk weather (warm, humid, $> 8 \text{ hrs}$ leaf wetness).

### B. Plant-Protection Regulatory Rules (Central Iowa Jurisdiction)

```
+-----------------------------------------------------------------------------------+
|                        EPA / IDALS SPRAY DRIFT & SAFETY RULES                      |
+-----------------------------------------------------------------------------------+
| Max Wind Speed     | 10 mph (Strict ceiling; mandatory buffer application)        |
| Min Boom Height    | 20 inches above crop canopy                                  |
| Aquatic Buffer Zone| 100-foot buffer setback from permanent streams / water bodies |
| Sensitive Crops    | 300-foot downwind buffer for Dicamba near non-DT soybeans    |
| Bee Caution (RT25) | Do not apply organophosphates/neonics during bloom/pollination|
| Restricted Entry   | Worker REI mandatory 12 to 48 hours post-application         |
+-----------------------------------------------------------------------------------+

```

* **Pre-Harvest Interval (PHI):**
* *Fungicides (e.g., Pyraclostrobin / Azoxystrobin):* **14 to 21 days** before harvest.
* *Post-emergence Herbicides (e.g., Glyphosate / Glufosinate):* **45 days** before harvest (or prior to R3 stage in soybeans / V8 in corn).


* **Rainfastness:** Products require **2 to 4 hours** dry time post-application; rainfall $< 2 \text{ hours}$ post-spray reduces treatment efficacy by **60% to 80%**.

---

Here is the complete **Priority 2: Soil, Water, and Nutrient Calibration Data Packet**, anchored to the **Clarion-Nicollet-Webster soil association** of Story County, Iowa (42°N), using citations and data from **Iowa State University Extension (Ag Decision Maker, PM 1688, PM 2015, PM 1714, CROP 3108)**, **NCERA-13 Upper Midwest Regional Research Committee**, **USDA-NRCS Web Soil Survey (SSURGO)**, and **Iowa Administrative Code (IAC 567 Chapter 65)**.

---

## 1. Primary Method References & Error Validation

### A. Method Authorities & Standards

* **NCERA-13 Regional Protocols:** *Recommended Chemical Soil Test Procedures for the North Central Region* (NCR Research Publication No. 221 / SB 1001).
* **pH / Buffer pH:** 1:1 soil-to-water slurry; Sikora or Woodruff buffer for lime requirement.
* **Mehlich-3 P & K:** Inductively Coupled Plasma Optical Emission Spectrometry (ICP-OES) or colorimetric ($P$), atomic absorption ($K$).
* **Organic Matter:** Loss-on-Ignition (LOI) at 360°C ($2\text{ hours}$) or Walkley-Black wet dichromate digestion.
* **Nitrate ($NO_3^-$-N):** 2M KCl extraction (1:10 soil:solution ratio), cadmium reduction colorimetric analysis.



### B. Empirical Repeat-Sample Uncertainty Bounds

* **Lab Repeatability ($\sigma_{\text{lab}}$ / CV):**
* $\text{pH}$: $\sigma = \pm 0.05$ to $\pm 0.08 \text{ units}$ (additive Gaussian).
* $\text{P}$ (Mehlich-3): $\text{CV} = \pm 4.5\% - 6.2\%$ across $15–80 \text{ ppm}$ ranges.
* $\text{K}$ (Mehlich-3): $\text{CV} = \pm 5.1\% - 7.0\%$ across $80–300 \text{ ppm}$ ranges.
* $\text{OM}$ (LOI): $\text{CV} = \pm 7.5\% - 10.0\%$ for $2.5\% - 5.0\% \text{ OM}$.
* $NO_3^-$-N: $\text{CV} = \pm 8.0\% - 12.0\%$ at typical $5–25 \text{ ppm}$ levels.


* **Field Composite Sampling Spatial Variance ($\sigma_{\text{field}}$ / CV):**
* $\text{pH}$: $\sigma = \pm 0.25 \text{ to } \pm 0.35 \text{ units}$ (driven by micro-topography and historical liming bands).
* $\text{P}, \text{K}, \text{OM}, NO_3^-$: $\text{CV} = \pm 18\% - 25\%$ (modeled as multiplicative lognormal $\text{Lognormal}(0, \sigma^2)$ where $\sigma = \sqrt{\ln(1 + \text{CV}^2)}$).



---

## 2. Soil Texture & Hydraulic Parameters (Story County - Clarion Association)

Values reflect **SSURGO / USDA-NRCS** physical properties for topsoil ($0–15 \text{ cm}$) and upper subsoil ($15–60 \text{ cm}$):

| Parameter | Unit | Clarion Loam (0–15 cm) | Webster Clay Loam (0–15 cm) | Nicollet Clay Loam (0–15 cm) |
| --- | --- | --- | --- | --- |
| **Bulk Density ($\rho_b$)** | $\text{g/cm}^3$ | 1.30 | 1.25 | 1.28 |
| **Field Capacity ($\theta_{\text{FC}}$)** | $\text{cm}^3/\text{cm}^3$ | 0.31 | 0.36 | 0.34 |
| **Permanent Wilting Point ($\theta_{\text{PWP}}$)** | $\text{cm}^3/\text{cm}^3$ | 0.14 | 0.19 | 0.16 |
| **Plant Available Water (PAW)** | $\text{cm/cm}$ | 0.17 | 0.17 | 0.18 |
| **Saturated Hydraulic Cond. ($K_{\text{sat}}$)** | $\text{mm/hr}$ | 25.0 | 10.0 | 15.0 |
| **Total Porosity ($\phi$)** | $\text{cm}^3/\text{cm}^3$ | 0.509 | 0.528 | 0.517 |
| **Organic Matter (OM)** | $\%$ | 3.2% | 4.5% | 4.0% |

### Depth Conversion Scaling Factor ($15 \text{ cm}$ topsoil)

$$\text{Conversion Factor} = \rho_b (\text{g/cm}^3) \times \text{Depth (cm)} \times 0.1 = 1.30 \times 15 \times 0.1 = \mathbf{1.95 \text{ kg/ha per ppm}}$$

---

## 3. Nitrogen Transformations, Mineralization, and Leaching Dynamics

### A. Mineralization & Immobilization

* **Net Mineralization Rate:** $1.5\% - 3.5\%$ of organic N mineralized per growing season (~$40–80 \text{ lb N/acre/year}$ on typical 3.5% OM soils).
* **Temperature & Moisture Response ($f_T, f_W$):**

$$R_{\text{min}} = R_{\text{base}} \times f_T(T) \times f_W(\theta)$$


* $f_T(T) = Q_{10}^{(T - 20)/10}$ ($Q_{10} = 2.0$, base temp $20^\circ\text{C}$; halts $< 4^\circ\text{C}$).
* $f_W(\theta) = \frac{\theta - \theta_{\text{PWP}}}{\theta_{\text{FC}} - \theta_{\text{PWP}}}$ for $\theta \le \theta_{\text{FC}}$; decays rapidly as $\theta \rightarrow \phi$ (anaerobic shift).


* **C:N Ratio Immobilization Threshold:**
* $\text{C:N} > 30:1$ (e.g., corn stalk residue): Net N immobilization ($20–40 \text{ lb N/ac}$ tied up in spring).
* $\text{C:N} < 20:1$ (e.g., soybean residue/legumes): Net N mineralization.



### B. Denitrification & Leaching

* **Denitrification Trigger:** Requires volumetric water content $\theta > 0.85 \times \phi$ (near saturation) and soil temperature $> 10^\circ\text{C}$.
* **Denitrification Loss Rate:** $2.0\% - 5.0\%$ of active $NO_3^-$ pool per day under saturated conditions.
* **Leaching Velocity (Tipping Bucket):**
When drainage flux $q_{\text{drain}} > 0$ (water infiltrating below root zone past $\theta_{\text{FC}}$):

$$\Delta NO_{3,\text{leached}} = NO_3^- \times \left(1 - \exp\left(-\frac{q_{\text{drain}}}{\theta_{\text{FC}} \times \Delta z}\right)\right)$$


* **Nitrate Credit Half-Life:** Dynamic $NO_3^-$ availability half-life is **30 days** during peak vegetative uptake and moisture leaching conditions.

---

## 4. Soil Interpretation & Crop Sufficiency Ranges (ISU PM 1688)

### A. Phosphorus & Potassium Categories (Mehlich-3 Extraction)

| Category | Soil Test P (ppm) | Soil Test K (ppm) | Recommendation Strategy |
| --- | --- | --- | --- |
| **Very Low** | $< 8$ | $< 90$ | Build-up + Crop Removal ($+30–50\%$) |
| **Low** | $9 - 15$ | $91 - 130$ | Build-up + Crop Removal ($+15–20\%$) |
| **Optimum** | **16 – 20** | **131 – 170** | **Maintenance (Crop Removal Only)** |
| **High** | $21 - 30$ | $171 - 200$ | $50\%$ Crop Removal or 0 |
| **Very High** | $> 30$ | $> 200$ | **0 Application Recommended** |

### B. Soil pH & Liming Thresholds

* **Target pH (Corn & Soybean):** **6.5** (6.9 if seeding Alfalfa).
* **Lime Recommendation (ENP):** If $\text{pH} < 6.0$, lime requirement is calculated via Buffer pH to supply Effective Calcium Carbonate Equivalent (ECCE/ENP) in $\text{lbs/acre}$.

### C. Secondary & Micronutrient Scope Exclusion

* **In Scope (Active Simulator Pools):** $\text{pH}$, Buffer pH, $\text{P}$ (Mehlich-3), $\text{K}$ (Mehlich-3), $\text{OM}$, $NO_3^-$-N, $NH_4^+$-N.
* **Explicit Exclusions (Not Simulated as Active Growth Drivers):** $\text{Ca}$, $\text{Mg}$, $\text{Na}$, $\text{CEC}$, $\text{Sulfur}$ ($\text{S}$), $\text{Zinc}$ ($\text{Zn}$). *These analytes remain unsupported in engine calculations.*

---

## 5. Manure Nutrient Characteristics & Application Constraints (ISU PM 1811)

### A. Excreta Nutrient Concentrations & Availability

| Species / System | Dry Matter (%) | Total N ($\text{lb/ton}$ or $\text{lb/kgal}$) | $P_2O_5$ ($\text{lb/ton}$ or $\text{kgal}$) | $K_2O$ ($\text{lb/ton}$ or $\text{kgal}$) | Year 1 N Availability ($\%$) |
| --- | --- | --- | --- | --- | --- |
| **Swine (Liquid Pit)** | 6.0% | 50 lb / 1,000 gal | 35 lb / 1,000 gal | 30 lb / 1,000 gal | **90% - 100%** |
| **Beef (Solid Feedlot)** | 35.0% | 15 lb / ton | 10 lb / ton | 12 lb / ton | **30% - 40%** |
| **Dairy (Liquid Slurry)** | 8.0% | 24 lb / 1,000 gal | 12 lb / 1,000 gal | 22 lb / 1,000 gal | **50% - 60%** |
| **Poultry (Dry Litter)** | 75.0% | 60 lb / ton | 55 lb / ton | 40 lb / ton | **70% - 80%** |

### B. Incorporation Volatilization Losses (Nitrogen)

* **Direct Injection / Immediate Incorporation ($< 5 \text{ hrs}$):** $< 5\%$ N volatilization loss.
* **Incorporated within 1–4 days:** $15\% - 30\%$ N volatilization loss.
* **Broadcast without incorporation ($> 4 \text{ days}$):** $30\% - 50\%$ N volatilization loss.

---

## 6. Official Regulatory NMP & Compliance Rules (State of Iowa / DNR)

*Governing Authority: Iowa Administrative Code (IAC) 567 Chapter 65 & Iowa Code § 459.*

```
+-----------------------------------------------------------------------------------+
|               OFFICIAL IOWA DNR MANURE MANAGEMENT PLAN (MMP / NMP) RULES           |
+-----------------------------------------------------------------------------------+
| Permitted Threshold| > 500 Animal Units (AU) in confinement (e.g., 1,250 finish pigs)|
| Application Limit  | Restricted to Crop N Removal Rate for target yield           |
| Annual Due Date    | Mandatory annual update filed by anniversary date of original|
| Record Retention   | Must retain application records on-farm for 5 YEARS          |
| Annual Fee         | $0.15 per Animal Unit compliance fee (Min $15, Max $500)     |
| Winter Restriction | Frozen/Snow-covered ground application banned (Dec 21 - Apr 1)|
| Waterway Setback   | 200-foot buffer from sinkholes, wells, lakes, rivers, streams |
+-----------------------------------------------------------------------------------+

```

### Official Rule vs. Simulation Engine Mapping

* **Commercial Synthetic Fertilizer NMP Threshold:** Iowa DNR regulates *Manure Management Plans (MMPs)* for livestock operations rather than capping synthetic nitrogen purchases on cash-grain farms.
* **Engine Implementation:** Synthetic N application threshold enforcement will remain **explicitly unconfigured/disabled** as established, while livestock manure operations enforce the **500 AU threshold** and annual update requirements under IAC 567 Chapter 65.

---

Here is the **Priority 3: Weather, Hazards, and Event Calibration Data Packet**, anchored to **Story County, Iowa (42°N / 93.6°W)** using observational data from **NOAA NCEI Climate Normals (Ames Station / USW00014933 / ISU Agronomy Farm)**, **Iowa Environmental Mesonet (IEM)**, **USDA NASS**, and **NWS Weather Forecast Office Des Moines (DMX)** event reports.

---

## 1. Reference Station Metadata & Climatological Baseline

### A. Station Metadata (Story County Anchor)

* **Primary Station:** Ames Municipal Airport / ISU Agronomy Farm (Ames, IA).
* **Identifier:** NOAA NCEI Station `USW00014933` / IEM `AMW`.
* **Coordinates:** Latitude **42.03°N**, Longitude **-93.62°W**, Elevation **290 m (951 ft)**.
* **Period of Record:** 1893–Present (30-Year Standard Climate Normals: **1991–2020**).

### B. Monthly Climatological Normals (1991–2020 Baseline)

| Month | Mean Max Temp (°C / °F) | Mean Min Temp (°C / °F) | Monthly Precip (mm / in) | Wet Days ($\ge 0.25\text{ mm}$) | Mean Solar Rad ($\text{MJ/m}^2/\text{day}$) | Reference ET ($\text{ET}_0, \text{mm/day}$) |
| --- | --- | --- | --- | --- | --- | --- |
| **Jan** | -1.7 / 29.0 | -10.6 / 13.0 | 23.6 / 0.93 | 5.8 | 6.8 | 0.8 |
| **Feb** | 0.8 / 33.5 | -8.3 / 17.0 | 31.0 / 1.22 | 6.1 | 10.2 | 1.2 |
| **Mar** | 8.2 / 46.8 | -2.4 / 27.7 | 53.8 / 2.12 | 8.2 | 14.5 | 2.4 |
| **Apr** | 16.1 / 61.0 | 4.1 / 39.4 | 97.5 / 3.84 | 10.8 | 18.2 | 3.8 |
| **May** | 22.1 / 71.8 | 10.6 / 51.1 | 123.4 / 4.86 | 12.4 | 21.6 | 4.9 |
| **Jun** | 27.2 / 81.0 | 16.1 / 61.0 | 134.1 / 5.28 | 11.2 | 24.1 | 5.8 |
| **Jul** | 29.1 / 84.4 | 18.1 / 64.6 | 112.3 / 4.42 | 9.4 | 24.8 | 6.1 |
| **Aug** | 27.9 / 82.2 | 16.9 / 62.4 | 114.8 / 4.52 | 9.1 | 21.5 | 5.2 |
| **Sep** | 24.4 / 76.0 | 11.8 / 53.2 | 88.9 / 3.50 | 8.1 | 16.8 | 3.7 |
| **Oct** | 16.9 / 62.4 | 5.0 / 41.0 | 67.3 / 2.65 | 7.9 | 11.8 | 2.3 |
| **Nov** | 8.2 / 46.8 | -2.1 / 28.2 | 47.8 / 1.88 | 6.5 | 7.4 | 1.1 |
| **Dec** | 0.8 / 33.4 | -7.9 / 17.8 | 34.3 / 1.35 | 6.2 | 5.6 | 0.7 |
| **Annual** | **15.0 / 59.0** | **3.4 / 38.1** | **959.0 / 37.75** | **101.8** | **15.3** | **3.2** |

---

## 2. Stochastic Weather Drivers & Precipitation Persistence

### A. Wet/Dry Day Markov Transition Matrix

Precipitation occurrence is modeled via a first-order two-state Markov chain where a "wet day" is defined as $\text{Precip} \ge 0.25 \text{ mm}$ ($0.01 \text{ in}$):

* $P(W\vert{}D)$ = Probability of a wet day following a dry day.
* $P(W\vert{}W)$ = Probability of a wet day following a wet day (persistence).

$$\begin{aligned} \text{Spring (M-A-M):} \quad & P(W\vert{}D) = 0.26, \quad P(W\vert{}W) = 0.48 \\ \text{Summer (J-J-A):} \quad & P(W\vert{}D) = 0.21, \quad P(W\vert{}W) = 0.42 \\ \text{Autumn (S-O-N):} \quad & P(W\vert{}D) = 0.18, \quad P(W\vert{}W) = 0.39 \\ \text{Winter (D-J-F):} \quad & P(W\vert{}D) = 0.15, \quad P(W\vert{}W) = 0.35 \end{aligned}$$

### B. Precipitation Amount Distribution (Skewed Lognormal / Gamma)

On wet days, daily rainfall amounts are drawn from a 2-parameter Gamma distribution ($\Gamma(k, \theta)$) where $k$ is the shape parameter and $\theta$ is the scale parameter:

* **Summer Storm Distribution:** $k = 0.65$, $\theta = 18.2 \text{ mm}$ (produces high variance with long upper-tail convective heavy events).
* **Spring Stratiform Distribution:** $k = 0.88$, $\theta = 9.5 \text{ mm}$ (more uniform widespread rains).

### C. Spatial Correlation Between Fields

For spatial grid cells across Story County ($20 \text{ km} \times 20 \text{ km}$ domain):

* **Temperature & Solar Radiation:** Highly spatially coherent across the county ($r > 0.98$ for fields separated by $< 15 \text{ km}$).
* **Convective Summer Rainfall (June–Aug):** Spatial decorrelation distance is short; spatial correlation follows exponential decay $r(d) = \exp(-d / d_0)$ where $d_0 = 8.5 \text{ km}$. Fields 10 km apart frequently experience localized storm divergence.

---

## 3. Historical Extreme Event Frequency & Impact Calibration

Observed historical return intervals ($T_R$) and direct agricultural impacts based on Central Iowa observational records (1950–2025):

```
+-----------------------------------------------------------------------------------+
|                     CENTRAL IOWA SEVERE EVENT RETURN INTERVALS                     |
+-----------------------------------------------------------------------------------+
| Derecho (Winds > 75 mph)  | 1-in-15 to 1-in-20 years (Aug 10, 2020 landmark event)|
| Major Riverine Flood      | 1-in-10 to 1-in-15 years (1993, 2008, 2010, 2024 events)  |
| Severe Agricultural Drought| 1-in-10 years (2012 severe, 2021-2023 moderate)       |
| Severe Hail (> 1.5 in)    | 1-in-3 years (Localized swath scale: 2-5 sq miles)    |
| Hard Late Spring Frost    | 1-in-12 years (Temp < -2.2°C / 28°F post-May 10)      |
| Early Autumn Freeze       | 1-in-15 years (Temp < -2.2°C / 28°F pre-Sept 25)     |
+-----------------------------------------------------------------------------------+

```

### Event-Specific Quantitative Impact Matrix

| Event Type | Direct Crop Impact | Facility / Infrastructure Impact | Equipment & Utility Impact |
| --- | --- | --- | --- |
| **Severe Derecho** (Wind > 80 mph) | Root lodging & stalk snap (green snap) on 60–90% of corn acres; **30%–70% yield loss** on flattened fields. Grain harvest speed slowed by **60%** (requires corn reels). | Structural collapse of upright grain bins (flat storage converted); roof damage to machine sheds. | Loss of off-grid utility power for **5–14 days** (halted continuous aeration/drying). |
| **Riverine Flood** (Inundation > 48 hrs) | Complete plant mortality if submerged > 48 hrs during V1–V6 stage; oxygen stress reduces root respiration. **100% loss in flooded lowlands**. | Wet-leg elevator pit flooding; grain bin foundation shifting/settling. | Field trafficability blocked ($\text{Days Suitable for Fieldwork} = 0$ for 14–21 days). |
| **Severe Drought** (Palmer DSFI < -3.5) | Silking desiccation (VT–R1); ear tip-dieback; premature leaf senescence. Yield reduced by **40%–60%** (e.g., 2012 county avg corn yield dropped to $105 \text{ bu/ac}$). | Dust accumulation in air intake systems; elevated risk of crop dryer fires. | Increased machinery engine overheating rates (+25%); accelerated tire/track wear. |
| **Hail (2-inch Stones)** | Severe defoliation & stem bruising. R1 stage corn: 100% defoliation = **100% yield loss**; R3 stage = **40% yield loss**. | Destruction of skylights, sheet metal denting, storage tank punctures. | Windshield cracking; cab glass replacement down-time (2–5 days). |
| **Hard Late Spring Frost** ($< -2.2^\circ\text{C}$) | Freezing death of growing point in emerged soybean (post-VC stage) requiring **replanting**. Corn below V5 survives (growing point underground). | No structural damage. | Replant operation logjam (fuel, seed supply, and planter labor surge). |

---

## 4. Crop Progress & Harvest Moisture Distributions (USDA NASS Baseline)

Historical benchmark dates and grain moisture progression for Story County:

### A. Typical Crop Phenology Benchmarks (5-Year Median Dates)

* **Corn:**
* Planting (50% complete): **May 2**
* Emergence (50% complete): **May 14**
* Silking / R1 (50% complete): **July 18**
* Black Layer / Physiological Maturity (50% complete): **September 20**
* Harvest (50% complete): **October 18**


* **Soybean:**
* Planting (50% complete): **May 8**
* Emergence (50% complete): **May 20**
* Blooming / R1 (50% complete): **July 12**
* Dropping Leaves / R7 (50% complete): **September 22**
* Harvest (50% complete): **October 8**



### B. In-Field Grain Drydown Rates (Post-Maturity)

* **Corn In-Field Drydown (Sept 20 – Oct 30):**
* Early fall (Warm, VPD $> 1.2 \text{ kPa}$): **0.5% to 0.75% moisture loss per day** (dropping from $30\%$ down to $20\%$).
* Late fall (Cool/Damp, temp $< 10^\circ\text{C}$, VPD $< 0.4 \text{ kPa}$): Drops to **0.1% to 0.2% moisture loss per day** (plateaus at $17\%–19\%$).


* **Soybean In-Field Drydown (Post-R8):**
* Rapid response to relative humidity (RH). Dries rapidly during low humidity afternoons (can drop **2% to 4% moisture in 6 hours**).
* Harvest target moisture: **13.0%** (Moisture $< 11\%$ increases pod shatter losses by **$0.5 \text{ bu/ac per 1\%}$**; moisture $> 13\%$ incurs elevator dockage).

---

Here is the **Priority 4: Grain Handling, Storage, and Markets Data Packet**, calibrated for Central Iowa cash-grain operations (Story County / Key Cooperative & Heartland Co-op baseline) using references from **Iowa State University Extension (Ag Decision Maker A3-10 / C2-24 / PM 1563)**, **USDA Agricultural Marketing Service (AMS)**, and **USDA Grain Inspection, Packers and Stockyards Administration (GIPSA) Official Standards**.

---

## 1. Grain In-Field Harvest Moisture & Post-Harvest Equilibrium (EMC)

### A. Typical Harvest Moisture Profiles (Story County Baseline)

| Crop | Target Commercial Moisture | Typical Field Harvest Range | Air Temperature & RH Impact |
| --- | --- | --- | --- |
| **Corn** | **15.0%** | 18.0% – 26.0% | High-temperature drying mandatory if harvested $> 17\%$. In-field drydown: $0.5\% - 0.75\%/\text{day}$ (Warm/Low RH) down to $0.1\%/\text{day}$ post-Oct 25. |
| **Soybeans** | **13.0%** | 11.0% – 16.0% | Extreme RH sensitivity. Dries down rapidly ($2\%–4\%$ drop during dry afternoon hours). Harvest $< 11\%$ causes shatter loss; $> 13\%$ incurs storage dockage. |
| **Winter Wheat** | **13.5%** | 13.0% – 18.0% | Harvested in July; rapid natural drying under high ambient heat. |
| **Oats / Barley** | **13.0% - 13.5%** | 12.5% – 16.0% | Susceptible to wind throw and weathering if left in field below $14\%$ moisture. |

### B. Equilibrium Moisture Content (EMC) Matrix

Calculated using the **Modified Oswin / Chung-Pfost Equations** for aeration fans operating at typical fall ambient air conditions:

$$\text{EMC} = \left[ \frac{-\ln(1 - \text{RH})}{K \cdot (T + C)} \right]^{1/E}$$

| Relative Humidity (RH) | Temperature = 10°C (50°F) Corn EMC | Temperature = 10°C (50°F) Soybean EMC | Temp = 20°C (68°F) Corn EMC | Temp = 20°C (68°F) Soybean EMC |
| --- | --- | --- | --- | --- |
| **50%** | 12.2% | 8.8% | 11.4% | 8.1% |
| **60%** | 13.6% | 10.3% | 12.8% | 9.6% |
| **70%** | 15.2% | 12.4% | 14.3% | 11.8% |
| **80%** | 17.3% | 15.5% | 16.3% | 14.7% |
| **90%** | 20.4% | 20.1% | 19.3% | 19.0% |

---

## 2. Dryer Kinetics, Energy Consumption, and Shrink

### A. High-Temperature Propane Dryer Curves (Continuous Flow / Cross-Flow)

* **Propane Consumption Formula:**

$$\text{Propane (gal/bu)} = 0.018 \text{ to } 0.022 \text{ gallons per point of moisture removed per bushel}$$



*(For example, drying corn from $22\%$ down to $15\%$ [$7\text{ points}$] consumes $\approx 0.14 \text{ gal/bu}$ of LP).*
* **Propane Energy Equivalent:** $\approx 1,500 - 2,000 \text{ BTU per lb of water evaporated}$.
* **Electricity Consumption:** Fans and stirring augers use $\approx 0.01 \text{ to } 0.02 \text{ kWh per bushel per point removed}$.
* **Throughput Capacity Penalty:** High-temperature continuous dryers drop in rated capacity by **$5.0\% - 6.5\%$ for each 1% increase in grain moisture** above $15\%$.

### B. Dry Shrink Calculation Formula

When drying grain from initial moisture $M_i$ to target moisture $M_f$, total weight loss includes water shrink plus handling/dust loss ($0.5\%$ handling loss multiplier):

$$\text{Total Shrink Factor (\%)} = \left( \frac{M_i - M_f}{100 - M_f} \right) \times 100 + 0.5\%$$

* **Standard Elevator Commercial Shrink Factor:** **1.35% to 1.40% per point of moisture removed** above $15.0\%$ (corn) or $13.0\%$ (soybeans).

---

## 3. Safe Grain Storage & Spoilage Kinetics (USDA / ISU PM 1563)

### A. Maximum Allowable Storage Time (MAST)

The number of days grain can be stored before losing **0.5% dry matter** (which drops grade from US No. 2 to No. 3 due to mold/spoilage):

| Grain Moisture | Soil/Grain Temp = 10°C (50°F) | Soil/Grain Temp = 15.6°C (60°F) | Soil/Grain Temp = 21.1°C (70°F) | Aeration Status |
| --- | --- | --- | --- | --- |
| **15.0% (Corn)** | 450 days | 200 days | 90 days | Continuous Aerated |
| **18.0% (Corn)** | 120 days | 50 days | 20 days | Non-aerated wet bin |
| **22.0% (Corn)** | 30 days | 12 days | 5 days | Immediate drying required |
| **26.0% (Corn)** | 10 days | 4 days | 2 days | Critical holding limit |
| **13.0% (Soybean)** | 300 days | 140 days | 60 days | Aerated storage |
| **16.0% (Soybean)** | 40 days | 18 days | 8 days | Severe mold risk |

### B. Mycotoxin & Spoilage Triggers

* **Aflatoxin (*Aspergillus flavus*):** Triggered by high grain temperatures ($> 26^\circ\text{C} / 80^\circ\text{F}$) combined with drought stress. FDA action level: **20 ppb** for human consumption/dairy feed; **200 ppb** for swine/beef feed.
* **Vomitoxin / DON (*Fusarium graminearum*):** Favored by wet, cool weather during flowering ($> 85\%\text{ RH}$). Discount threshold: $> 2.0 \text{ ppm}$; rejected if $> 5.0 \text{ ppm}$.

---

## 4. Official USDA Grain Grade Standards & Elevator Discounts

### A. US Standard Grade Requirements

| Grade | Min Test Weight (Corn) | Max Total Damage (Corn) | Min Test Weight (Soybean) | Max Total Damage (Soybean) | Max Foreign Material (Soybean) |
| --- | --- | --- | --- | --- | --- |
| **U.S. No. 1** | 56.0 lb/bu | 3.0% | 56.0 lb/bu | 2.0% | 1.0% |
| **U.S. No. 2** | **54.0 lb/bu** | **5.0%** | **54.0 lb/bu** | **3.0%** | **2.0%** |
| **U.S. No. 3** | 52.0 lb/bu | 7.0% | 52.0 lb/bu | 5.0% | 3.0% |
| **U.S. No. 4** | 49.0 lb/bu | 10.0% | 49.0 lb/bu | 8.0% | 5.0% |

### B. Commercial Elevator Discount Schedules (Story County / Central Iowa Standard)

* **Moisture Dockage (Corn):**
* $15.1\% - 17.0\%$: $\$0.04$ per bushel per $0.5\%$ moisture point.
* $> 17.0\%$: $\$0.05$ per bushel per $0.5\%$ moisture point (or subject to custom drying charge: $\$0.045/\text{bu}/\text{point} + \$0.12/\text{bu}$ base handling).


* **Test Weight Discount (Corn):**
* $53.0 - 53.9 \text{ lb/bu}$: $-\$0.02/\text{bu}$.
* $52.0 - 52.9 \text{ lb/bu}$: $-\$0.04/\text{bu}$.
* $< 50.0 \text{ lb/bu}$: $-\$0.10/\text{bu} + \$0.04$ for each lb below 50.


* **Heat Damage / Mold Discount:**
* Total damage $> 5.0\%$: $-\$0.03/\text{bu}$ per $1.0\%$ damage up to $10.0\%$.



---

## 5. Commercial Logistics & Market Structure (Central Iowa Baseline)

### A. Infrastructure Capacities & Queueing

* **Farm Semi-Truck Trailer Capacity:** 900 to 1,000 bushels ($50,000–56,000 \text{ lbs}$ legal payload).
* **Elevator Receiving Dump Scale Capacity:** 15,000 to 20,000 bushels/hour.
* **Harvest Peak Queue Delays (October):** Unloading wait times at regional country elevators (e.g., Key Cooperative, Heartland Co-op) range from **15 minutes** (off-peak) to **90–120 minutes** during peak afternoon delivery surges ($14:00 - 18:00$).

### B. Local Basis & Pricing Mechanics (Story County, IA)

```
+-----------------------------------------------------------------------------------+
|               CENTRAL IOWA CASH GRAIN & BASIS MATRIX (STORY COUNTY)                |
+-----------------------------------------------------------------------------------+
| Corn Harvest Basis (Oct/Nov)   | -0.35 to -0.45 vs. CBOT Dec Futures               |
| Corn Post-Harvest Basis (Spring)| -0.10 to -0.20 vs. CBOT May/Jul Futures           |
| Soybean Harvest Basis (Oct)    | -0.65 to -0.78 vs. CBOT Nov/Jan Futures           |
| Soybean Spring Basis (March)   | -0.30 to -0.42 vs. CBOT Mar/May Futures           |
| Commercial Storage Rate        | $0.14/bu initial (first 3 mos) + $0.03/bu/month    |
+-----------------------------------------------------------------------------------+

```

* **Deferred Pricing / Price-Later Contracts (DP):** Allows delivery of unpriced grain; incurs a DP fee of **$0.05/bu/month** until priced or converted to cash sale.

---

Here is the **Priority 5: Machinery, Labor, Facilities, and Regulatory Legal Constraints Data Packet**, calibrated for Central Iowa cash-grain and livestock operations (Story County baseline) using references from the **2026 Iowa Farm Custom Rate Survey (ISU Extension File A3-10)**, **USDA NASS Farm Labor Reports**, and **Iowa Department of Transportation (Iowa DOT) Regulations**.

---

## 1. Representative Machinery, Implement Performance, & Fuel Use

Field efficiency accounts for turning losses, headland maneuvers, and minor loading/unloading delays. Fuel consumption rates are based on typical diesel engine performance under central Iowa soil conditions.

| Machine / Implement Combination | Rated Width | Field Speed | Field Efficiency | Effective Capacity | Fuel Use (Diesel) | Power Requirement | Operator Labor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Tractor & 12-Row Planter** | $30 \text{ ft}$ ($9.1\text{ m}$) | $5.5 \text{ mph}$ | $75\%$ | $\sim 18.0 \text{ ac/hr}$ | $1.85 \text{ gal/ac}$ | $250 - 300 \text{ PTO hp}$ | $0.055 \text{ hr/ac}$ |
| **Combine (12-Row Corn Head)** | $30 \text{ ft}$ ($9.1\text{ m}$) | $4.2 \text{ mph}$ | $70\%$ | $\sim 12.5 \text{ ac/hr}$ | $3.50 \text{ gal/ac}$ | $375 - 450 \text{ Engine hp}$ | $0.080 \text{ hr/ac}$ |
| **Combine (35-ft Draper Soybean)** | $35 \text{ ft}$ ($10.7\text{ m}$) | $4.8 \text{ mph}$ | $75\%$ | $\sim 15.5 \text{ ac/hr}$ | $2.60 \text{ gal/ac}$ | $375 - 450 \text{ Engine hp}$ | $0.065 \text{ hr/ac}$ |
| **Tractor & 33-ft Tandem Disk** | $33 \text{ ft}$ ($10.0\text{ m}$) | $6.0 \text{ mph}$ | $82\%$ | $\sim 24.0 \text{ ac/hr}$ | $1.45 \text{ gal/ac}$ | $275 - 325 \text{ PTO hp}$ | $0.042 \text{ hr/ac}$ |
| **Self-Propelled Sprayer (90-ft Boom)** | $90 \text{ ft}$ ($27.4\text{ m}$) | $14.0 \text{ mph}$ | $65\%$ | $\sim 52.0 \text{ ac/hr}$ | $0.32 \text{ gal/ac}$ | $250 \text{ Engine hp}$ | $0.019 \text{ hr/ac}$ |
| **Tractor & 11-Shank Chisel Plow** | $18 \text{ ft}$ ($5.5\text{ m}$) | $5.0 \text{ mph}$ | $78\%$ | $\sim 10.5 \text{ ac/hr}$ | $2.80 \text{ gal/ac}$ | $300 - 350 \text{ PTO hp}$ | $0.095 \text{ hr/ac}$ |

---

## 2. Maintenance, Repairs, Depreciation, and Reliability

* **Repair & Maintenance Costs:** Modeled as a cumulative percentage of the machine's initial list price over its lifespan. For high-wear implements (e.g., tillage sweeps, planter meter units), annual repairs average **$3\% - 5\%$ of new replacement cost** per 100 hours of operation.
* **Breakdown Frequency & Downtime Risk:**
* Mainline tractors/combines exhibit an average failure rate of **1 breakdown per 250 operating hours**, with minor electrical/hydraulic fixes consuming 2–4 hours.
* Major component failures (transmission, engine, rotor drive) occur at a rate of **1 per 1,500–2,000 hours**, resulting in 2–5 days of repair downtime.


* **Parts Lead Times:** Peak harvest season (October/November) introduces parts delivery delays of **24 to 72 hours** for non-stocked regional dealer inventory (John Deere / Case IH dealer network).
* **Depreciation & Resale Curve:** Standard declining-balance depreciation. Combines and high-tech tractors lose **40%–50% of value in the first 5 years**, stabilizing into a linear depreciation slope between years 6 and 15.

---

## 3. Custom-Hire Rates & Regional Market Dynamics (2026 Iowa Survey Baseline)

Derived from the *2026 Iowa Farm Custom Rate Survey (ISU Extension File A3-10)*:

| Field Operation | Average Rate ($/acre) | Typical Range ($/acre) | Notes & Inclusions |
| --- | --- | --- | --- |
| **Corn Combining** | **$47.00 / ac** | $\$32.00 - \$175.00$ | Includes fuel, operator, and combine/header. Add $+\$6.50$ for grain cart support. |
| **Soybean Combining** | **$47.00 / ac** | $\$32.00 - \$175.00$ | Draper head additions standard on modern rates. |
| **Planting (with fertilizer/monitor)** | **$31.25 / ac** | $\$16.00 - \$45.00$ | Excludes seed and chemical material costs. |
| **Tandem Disking** | **$19.80 / ac** | $\$10.00 - \$30.00$ | Tractor and heavy disk implement. |
| **Chisel Plowing / Disk-Chisel** | **$23.20 / ac** | $\$10.00 - \$28.00$ | Primary tillage. |
| **Dry Fertilizer Application (Spread)** | **$8.15 / ac** | $\$5.00 - \$15.00$ | Bulk spreader custom application. |
| **Anhydrous Ammonia Application** | **$28.35 / ac** | $\$17.00 - \$37.00$ | Knifed injection, excluding N material cost. |
| **Continuous Flow Grain Drying** | **$0.055 / point / bu** | $\$0.04 - \$0.08$ | Covers fuel, electricity, and labor per bushel per moisture point. |

* **High-Demand Pricing Effect:** During tight weather windows (e.g., shortened harvest seasons due to October rains), custom rates surge by **15% to 25%** due to machine scarcity and timeliness premiums.

---

## 4. Labor Economics, Wage Ranges, and Rules

* **Worker Wage Rates (USDA NASS Northern Plains / Corn Belt):**
* *All Hired Workers Average Gross Wage:* **$19.10 per hour**.
* *Field Workers:* **$18.42 per hour**.
* *Livestock Workers:* **$17.45 per hour**.


* **Overtime & Benefits:** Agricultural field labor is traditionally exempt from federal overtime requirements (FLSA), though skilled equipment operators in commercial custom operations typically receive standard hourly wages with performance bonuses. Fringe benefits (housing, health stipends) average **12%–15%** of base wages.
* **Seasonal Labor Supply & Onboarding:** Local labor pool is highly constrained during peak spring planting (April–May) and autumn harvest (October–November). Onboarding/safety training for temporary seasonal grain cart or truck drivers requires **8 to 16 hours** of OSHA and machinery safety instruction.

---

## 5. Facility, Bin, and Dryer Capacities & Costs

* **On-Farm Grain Storage Capital Cost:** **$4.00 to $5.50 per bushel** of erected capacity for large-diameter corrugated steel bins complete with full aeration floors, sweep augers, and temperature monitoring cables.
* **Continuous-Flow Dryer Capital & Operating Cost:** Commercial-scale 10–12 ton/hr continuous gas dryers require an initial capital outlay of **$60,000–$120,000**, with operating costs driven primarily by liquid propane ($0.14–$0.18 per bushel for a 7-point moisture reduction).
* **Maintenance & Repair Reserve:** Fixed annual facility maintenance budget of **1.5% of replacement value** for bins, augers, and legs.

---

## 6. Iowa Transportation, Road Limits, and Safety Regulations

```
+-----------------------------------------------------------------------------------+
|               IOWA DOT AGRICULTURAL TRANSPORT & SAFETY CONSTRAINTS                 |
+-----------------------------------------------------------------------------------+
| Gross Vehicle Weight (GVW) | 80,000 lbs on Interstates; state/county limits vary. |
| Spring Frost Law           | Secondary county road limits slashed to 10,000–15,000 lbs/axle (Feb–Apr).|
| CDL Agricultural Exemption | Waived for farmers operating within 150 air miles of farm.|
| Implement of Husbandry     | Width limits up to 15.5 ft permitted during daylight with slow-moving vehicle (SMV) emblem and amber strobe lights.|
| Pesticide Application Rule | Mandatory adherence to product label wind caps (< 10 mph) and buffer zones (100 ft water bodies).|
+-----------------------------------------------------------------------------------+

``` 

---

Here is the **Priority 6: Livestock, Dairy, and Apiary Calibration Data Packet**, calibrated for Central Iowa baseline operations (Story County / Midwest production standards) using benchmarks from **Iowa State University Extension (Ag Decision Maker B1-21, B1-30, B1-40, PM 1811)**, **USDA NASS/AMS**, **Midwest Plan Service (MWPS)**, and **Honey Bee Health Coalition (HBHC)** guidelines.

---

## 1. Species-Specific Lifecycle, Feed Rations, and Manure Matrix

All values distinguish between **confinement** vs. **pasture/extensive** production systems where applicable.

| System / Species | Age / Stage | Production / Growth Curve | Feed Intake & Ration Composition | Feed Conversion Ratio (FCR) | Mortality Rate (%) | Manure Output & Nutrient Load |
| --- | --- | --- | --- | --- | --- | --- |
| **Swine (Finish - Confinement)** | $50 \text{ lbs} \rightarrow 285 \text{ lbs}$ ($115 \text{ days}$) | Avg Daily Gain (ADG): **1.85 – 2.05 lb/day** | Corn (75%), Soybean Meal (20%), DDGS/Vits (5%). $5.8 - 6.5 \text{ lb/day}$ total intake. | **2.85 – 3.10** ($\text{lb feed}/\text{lb gain}$) | **2.5% – 3.5%** | $1.2 \text{ gal/hd/day}$ liquid pit ($50 \text{ lb N}, 35 \text{ lb } P_2O_5 / 1,000 \text{ gal}$). |
| **Beef Feedlot (Confinement/Lot)** | $650 \text{ lbs} \rightarrow 1,400 \text{ lbs}$ ($210 \text{ days}$) | ADG: **3.20 – 3.65 lb/day** | High-energy finishing TMR: Flaked corn (60%), Silage (15%), DDGS (20%), Supp (5%). | **5.80 – 6.40** ($\text{lb DM}/\text{lb gain}$) | **1.2% – 2.0%** | $65 \text{ lb/hd/day}$ solid manure ($15 \text{ lb N}, 10 \text{ lb } P_2O_5 / \text{ton}$). |
| **Beef Cow-Calf (Pasture/Winter Hay)** | Mature Cow ($1,300 \text{ lbs}$) + Calf | Calving rate: **88–92%**; Calf Weaning Wt: **550 lbs** ($205 \text{ days}$) | Summer: Pasture ($26 \text{ lb DM/day}$). Winter: Mixed Hay ($28 \text{ lb DM/day}$) + Mineral. | N/A (Forage-based) | Calf: **3.5%**; Cow: **1.0%** | Grazing dung/urine distributed; winter lot manure $10 \text{ tons/cow/yr}$. |
| **Broiler (Confinement Barn)** | Day-old $\rightarrow 6.2 \text{ lbs}$ ($42 \text{ days}$) | ADG: **0.14 lb/day** | Starter/Grower/Finisher: Corn/Soy crumbles ($21\% \rightarrow 18\%$ protein). | **1.65 – 1.80** | **3.0% – 4.5%** | $2.5 \text{ lbs}$ litter per bird finished ($60 \text{ lb N}, 55 \text{ lb } P_2O_5 / \text{ton}$). |
| **Layer (Cage-Free Barn)** | $18 \text{ wks} \rightarrow 80 \text{ wks}$ (Hen) | Peak laying rate: **92–95%** ($290 \text{ eggs/hen/yr}$) | Layer mash ($16\% \text{ protein}, 4.0\% \text{ Calcium}$). $0.24 \text{ lb/day}$. | **1.95** ($\text{lb feed}/\text{doz eggs}$) | **5.0% – 7.0%** annual | $0.20 \text{ lb manure/hen/day}$ ($35 \text{ lb N}, 28 \text{ lb } P_2O_5 / \text{ton}$). |
| **Sheep (Pasture/Drylot Finish)** | $45 \text{ lbs} \rightarrow 135 \text{ lbs}$ ($110 \text{ days}$) | ADG: **0.75 – 0.90 lb/day**; Lambing rate: **150–175%** | Grazing + finishing grain mix ($14\% \text{ CP}$). $3.8 \text{ lb DM/day}$. | **4.50 – 5.20** | Lamb: **5.0%**; Ewe: **2.0%** | $4.0 \text{ lb/hd/day}$ solid manure ($20 \text{ lb N}, 8 \text{ lb } P_2O_5 / \text{ton}$). |

---

## 2. Dairy Subsystem Calibration & Production Curves

### A. Lactation & Dry-Off Curves (Wood’s Lactation Model)

Daily milk production ($Y_t$ in lbs at day $t$ post-calving):


$$Y_t = a \cdot t^b \cdot e^{-c t}$$

* **Peak Yield ($t = 50–60 \text{ days}$):** **85 – 100 lbs/day** (Holstein commercial herd baseline).
* **Lactation Length:** **305 days** active lactation, followed by a **60-day dry period**.
* **Rolling Herd Average (RHA):** **24,500 – 26,500 lbs milk / cow / year**.

### B. Quality Thresholds, Penalties, & Milk Pricing Structure

* **Class III Base Milk Price (Central Iowa Baseline):** **$17.50 to $19.50 per cwt** ($100 \text{ lbs}$).
* **Component Premiums / Discounts:**
* True Protein: Base $3.1\%$; $+/-\ \$1.80 - \$2.40 / \text{lb}$ per point.
* Butterfat: Base $3.8\%$; $+/-\ \$2.10 - \$2.85 / \text{lb}$ per point.


* **Somatic Cell Count (SCC) Quality Adjustments:**
* Standard Baseline: $200,000 \text{ cells/mL}$.
* Quality Premium ($< 100,000 \text{ cells/mL}$): $+\$0.40 / \text{cwt}$.
* Penalty ($350,000 - 500,000 \text{ cells/mL}$): $-\$0.75 / \text{cwt}$.
* **Regulatory Rejection Limit:** $\ge 750,000 \text{ cells/mL}$ (or any detectable antibiotic residue testing positive via Grade-A Beta-lactam screen $\rightarrow$ entire tank discarded, producer charged for full tanker truck load).



### C. Resource & Infrastructure Requirements

* **Total Mixed Ration (TMR):** $50–55 \text{ lbs DM/cow/day}$ (50% Corn Silage / Alfalfa Haylage, 50% Concentrates / Corn Grain / Protein Supp).
* **Water Consumption:** $35 – 50 \text{ gallons/cow/day}$ (surging to $60+ \text{ gal/day}$ when ambient temp $> 30^\circ\text{C} / 86^\circ\text{F}$).
* **Energy & Cooling:** Parlor milking, vacuum pumps, and bulk tank cooling consume **800 – 1,100 kWh / cow / year** ($110–$150/cow/year).

---

## 3. Apiary & Honey Bee Calibration (Story County Baseline)

### A. Story County Forage & Bloom Calendar

```
+-----------------------------------------------------------------------------------+
|               CENTRAL IOWA APIARY FORAGE & BLOOM CALENDAR                         |
+-----------------------------------------------------------------------------------+
| Dandelion & Tree Pollen (Spring Build-up)| April 15 - May 20 (Brood rearing stimulus) |
| White Dutch & Alsike Clover (Major Flow) | June 1 - July 15 (Main honey surplus flow)|
| Sweetclover & Alfalfa                    | June 20 - August 10 (Secondary honey flow) |
| Goldenrod & Aster (Fall Stores)          | August 25 - October 15 (Wintering stores)  |
+-----------------------------------------------------------------------------------+

```

### B. Weather & Nectar Flow Kinetics

* **Flight Limits:** Foraging halts if ambient temperature $< 12.8^\circ\text{C}$ ($55^\circ\text{F}$), wind speed $> 20 \text{ mph}$, or during continuous rainfall.
* **Nectar Secretion Optimum:** Daytime temps $26^\circ\text{C} - 32^\circ\text{C}$ ($78^\circ - 90^\circ\text{F}$) with adequate topsoil moisture. High heat ($> 36^\circ\text{C}$) or severe drought desiccates floral nectaries, stopping honey accumulation.

### C. Colony Economics, Survival, and Treatment Protocols

| Parameter / Operational Step | Calibrated Baseline Value | Notes & Rules |
| --- | --- | --- |
| **Annual Honey Yield per Colony** | **55 – 75 lbs / hive / year** | Surplus harvestable above the $60 \text{ lbs}$ winter reserve. |
| **Honey Valuation (Bulk / Local)** | **$5.00 / lb** | Local producer packed price (bulk wholesale = $\$2.20/lb$). |
| **Varroa Mite Treatment Cost** | **$8.00 / colony / application** | Formic Pro or Amitraz strips (2 treatments/yr: Spring & Fall). |
| **Mite Efficacy & Knockdown** | **80%–85% immediate; 90%–95% total** | Formic acid handles capped brood mites; Amitraz kills phoretic mites. |
| **Treatment Withdrawal Window** | **56 Days Total** | 42-day active strip presence + 14-day safety window before placing honey supers. |
| **Annual Queen Failure / Mortality** | **15% – 20% annual chance** | Requeening cost = **$45.00 / queen**; 21–28 day brood break lag. |
| **Winter Colony Losses** | **25% – 35% annual loss** | Driven by Varroa virus vectoring, cold snap duration, and store depletion. |
| **Pollination Contract Fee** | **$65 – $90 / hive** | Regional placement (e.g., pumpkin/apple pollination contracts). |

---

## 4. Livestock Health, Disease Controls, and Regulatory Reporting

### A. Reportable Diseases & Mandatory Quarantines

* **Swine:** African Swine Fever (ASF), PRRS, PEDv. State Veterinarian (IDALS) mandates an immediate **3-mile movement standstill** upon confirmed ASF detection; trace-back logs required for all swine shipments within 30 days.
* **Cattle:** Bovine Tuberculosis, Brucellosis, Highly Pathogenic Avian Influenza (HPAI in lactating dairy). Positive HPAI tests require isolation and a **14-day milk hold** for affected cows.
* **Poultry:** HPAI (*H5N1*). Confirmation triggers immediate depopulation of the affected premises, a **6.2-mile (10 km) control zone**, and mandatory NASS/USDA indemnity appraisal.

### B. Drug Withdrawal Periods (Mandatory Pre-Slaughter Hold)

* **Injectable Antibiotics (e.g., Oxytetracycline / Tulathromycin):** **18 to 28 days** prior to slaughter.
* **Medicated Feed Additives:** **5 to 7 days** withdrawal.
* **Violation Consequences:** Residue detection at slaughter facilities causes total carcass condemnation, producer blacklisting, and FDA civil penalties.

---

Here is the complete **Priority 7: Finance, Markets, Insurance, and Government Programs Data Packet**, calibrated specifically for **Story County, Iowa (42°N)** for the **2025/2026 crop year** using current official policy provisions and parameters from **USDA Risk Management Agency (RMA)**, **USDA Farm Service Agency (FSA)**, **Iowa State University Extension (Ag Decision Maker)**, **Iowa Department of Revenue**, and **Iowa Administrative Code (IAC 567 Chapter 65)**.

---

## 1. Crop Insurance Policy Provisions (USDA RMA — Story County, IA)

*Governing Sources: USDA RMA 2025/2026 Commodity Exchange Price Provisions (CEPP), Common Crop Insurance Policy (CCIP), Iowa Crop Insurance Table of Special Provisions.*

### A. Price Guarantees & Discovery Windows

* **Corn (Revenue Protection - RP):**
* **Projected Price (February):** **$4.62 / bu** (Discovered Feb 1 – Feb 28 via CBOT Dec Corn Futures contract).
* **Harvest Price (October):** **$4.75 / bu** (Discovered Oct 1 – Oct 31 via CBOT Dec Corn Futures contract).


* **Soybeans (Revenue Protection - RP):**
* **Projected Price (February):** **$11.09 / bu** (Discovered Feb 1 – Feb 28 via CBOT Nov Soybean Futures contract).
* **Harvest Price (October):** **$12.63 / bu** (Discovered Oct 1 – Oct 31 via CBOT Nov Soybean Futures contract).



### B. Standard Coverage Levels, Subsidy Rates, & Premium Rates

* **Approved Actual Production History (APH) Baseline:** Story County benchmark APH = **205 bu/ac (Corn)**, **62 bu/ac (Soybeans)**.
* **Coverage Levels:** Available from $50\%$ to $85\%$ in $5\%$ increments.

| Coverage Level | Enterprise Unit (EU) Subsidy % | Basic / Optional Unit Subsidy % | Approx Producer Premium (Corn, $/ac) | Approx Producer Premium (Soy, $/ac) |
| --- | --- | --- | --- | --- |
| **65%** | 80% | 59% | $3.50 – $4.80 | $2.10 – $3.20 |
| **75%** | 77% | 55% | $6.80 – $8.50 | $4.20 – $5.90 |
| **80%** | 68% | 48% | $11.50 – $14.20 | $7.80 – $9.60 |
| **85%** | 53% | 38% | **$21.00 – $26.50** | **$13.50 – $17.00** |

### C. Operational Rules & Critical Dates (Story County Baseline)

* **Sales Closing Date:** **March 15**.
* **Final Planting Dates:**
* **Corn:** **May 31**.
* **Soybeans:** **June 15**.


* **Late Planting Period:** 25 days following the final planting date. Guarantee drops by **1.0% per day** delayed.
* **Prevented Planting Provision:**
* Coverage factor: **55%** of original revenue guarantee for corn, **60%** for soybeans (if unplanted due to excess rain/waterlogging by the end of late planting period).


* **Replant Requirements & Payments:**
* Replant payment trigger: Minimum 20 acres or 20% of the unit.
* Maximum replant indemnity: **8 bu × Projected Price** for corn ($\approx \$36.96/\text{ac}$); **3 bu × Projected Price** for soybeans ($\approx \$33.27/\text{ac}$).


* **Acreage Reporting Deadline:** **July 15**.
* **Production Reporting / Premium Due Date:** **August 15**.
* **Notice of Loss / Claim Deadline:** Within **72 hours** of discovering damage or harvest completion (final claim filing cutoff: **December 10**).

---

## 2. USDA FSA Programs (ARC / PLC & Conservation Compliance)

*Governing Sources: USDA FSA 2026 ARC/PLC Program Rules & 7 CFR Part 1412.*

### A. Reference Prices & Statutory Loan Rates

| Commodity | Statutory Reference Price | Effective Reference Price (2026) | National Marketing Assistance Loan Rate | Max PLC Payment Rate |
| --- | --- | --- | --- | --- |
| **Corn** | $4.10 / bu | **$4.42 / bu** | $2.42 / bu | $2.00 / bu |
| **Soybeans** | $10.00 / bu | **$10.71 / bu** | $6.82 / bu | $3.89 / bu |
| **Wheat** | $6.35 / bu | **$6.35 / bu** | $3.72 / bu | $2.63 / bu |
| **Oats** | $2.40 / bu | **$2.40 / bu** | $2.00 / bu | $0.40 / bu |

### B. Payment Mechanics & Constraints

* **Price Loss Coverage (PLC):** Payment triggers if Marketing Year Average (MYA) price $< \text{Effective Reference Price}$.

$$\text{Payment} = 85\% \times \text{Base Acres} \times \text{PLC Yield} \times \max(0, \ \text{Effective Ref Price} - \text{MYA Price})$$


* **Agriculture Risk Coverage (ARC-CO):** Triggers if County Revenue $< 86\%$ of Benchmark County Revenue. Payment capped at **10% of Benchmark Revenue**.
* **Enrollment Deadlines:** Annual contract sign-up runs **Sept 16 – Dec 11** for the active crop year.
* **Payment Caps & Eligibility:** Capped at **$125,000 per person/entity** annually. Adjusted Gross Income (AGI) limit: $< \$900,000$ 3-year average. Mandatory compliance with Highly Erodible Land Conservation (HELC) and Wetland Conservation (WC - Form AD-1026).
* **Sequestration Discount:** Payments are subject to an annual **5.7% federal sequestration reduction**.

---

## 3. Grants, Cost-Share, and State Conservation Programs

*Governing Sources: Iowa Department of Agriculture and Land Stewardship (IDALS) & USDA-NRCS EQIP Guidelines.*

* **IDALS Cost-Share (First-Time Cover Crops):** **$25.00 / acre** for first-time cereal rye/cover crop adopters ($15.00/ac for repeat applicants), capped at 160 acres.
* **NRCS EQIP (Environmental Quality Incentives Program):**
* Cover Crop Rate: **$34.00 – $42.00 / acre** (higher for multi-species mixes).
* No-Till / Strip-Till Incentive: **$18.00 / acre** for 3 years.
* Waterway / Buffer Installation: 75% to 90% structural cost reimbursement.


* **Reimbursement Lag:** Funds paid retroactively after post-application field inspection verification (**60–120 day payout lag** following practice completion).

---

## 4. Federal and Iowa Agricultural Tax Specifications

> **Notice on Tax Modeling:** The tax mechanics described here represent simplified educational and computational models for simulation engines, not legal tax advice.

### A. Accounting & Income Rules

* **Cash-Basis Accounting:** Income recognized in the year cash/check is received; expenses deducted in the year paid.
* **Prepaid Inputs Limit:** Prepaid farm supplies (seed, fertilizer, fuel bought in December for next season) deductible up to **50% of total non-prepaid farm operating expenses**.

### B. Depreciation & Expensing

* **Section 179 Expensing Limit:** Up to **$1,220,000** for eligible new/used machinery and grain storage structures, with phase-out beginning at $3,050,000 total equipment purchases.
* **Bonus Depreciation:** Phase-out schedule (60% in 2024, 40% in 2025, 20% in 2026).
* **MACRS Recovery Periods:** 7-year life for farm machinery/equipment; 10-year life for single-purpose agricultural buildings/grain bins (using 150% declining balance).

### C. Estimated Taxes & Iowa Local Taxes

* **Qualified Farmer Exemption:** If $\ge 2/3$ of gross income is derived from farming, quarterly estimated tax payments are waived if the entire tax balance is paid by **March 1** following the tax year.
* **Iowa Commercial Real Estate / Farm Property Tax:** Calculated on assessed agricultural land productivity value. Story County average farm property tax = **$32.00 – $42.00 per acre**.

---

## 5. Credit, Financing, and FSA Direct / Guaranteed Loans

*Governing Sources: USDA FSA Farm Loan Programs & Farm Credit Services of America (FCSA).*

| Loan Product | Maximum Limit | Interest Rate (2025/2026 Standard) | Term & Repayment | Collateral Requirements |
| --- | --- | --- | --- | --- |
| **FSA Direct Operating Loan** | $400,000 | **5.375%** | 1 to 7 years | Annual crop lien, livestock, or equipment. |
| **FSA Direct Farm Ownership** | $600,000 | **6.250%** | Up to 40 years | First mortgage on real estate (max 100% LTV). |
| **FSA Microloan (Operating)** | $50,000 | **5.375%** | 1 to 7 years | Streamlined application, junior lien accepted. |
| **FSA Guaranteed Loan (Bank)** | $2,558,000 | Bank Prime $+ 1.5\%$ | 1 to 7 yrs (Op) / 30 yrs (RE) | Commercial lender underwriting; 90% FSA guarantee. |
| **Commercial Operating Line** | Variable | **7.75% – 8.75%** | 1 year (Annual revolving) | Blanket lien on crops, grain inventory, and A/R. |

* **Loan Denial Prerequisites:** Working capital ratio $< 0.10$, Debt-to-Asset ratio $> 0.70$, or debt service coverage ratio (DSCR) $< 1.15 \times$ triggers commercial credit denial, forcing fallback to FSA direct/guaranteed programs.

---

## 6. Farmland Values, Cash Rents, and Financial Benchmarks (Story County, IA)

*Governing Sources: 2025/2026 Iowa State Extension Farmland Value & Cash Rent Surveys (File C2-10).*

```
+-----------------------------------------------------------------------------------+
|               STORY COUNTY, IOWA FARMLAND & ECONOMIC BENCHMARKS                   |
+-----------------------------------------------------------------------------------+
| Overall Average Cash Rent      | $270.00 / acre                                   |
| High-Quality Land Rent (CSR2>85)| $330.00 / acre                                   |
| Medium-Quality Land Rent       | $285.00 / acre                                   |
| Low-Quality Land Rent          | $245.00 / acre                                   |
| Average Farmland Purchase Price| $11,800 - $12,500 / acre                         |
| Corn Belt Farm Hired Labor Wage| $19.10 / hour gross                              |
+-----------------------------------------------------------------------------------+

```

### Key Financial Ratios (FINBIN Benchmarks - Top 20% Iowa Cash Grain Farms)

* **Net Farm Income (NFI):** Target **$120.00 – $180.00 / acre** (across corn/soybean rotations).
* **Operating Profit Margin Ratio:** Target **$> 20.0\%$**.
* **Asset Turnover Ratio:** Target **$> 25.0\%$**.

---

## 7. Regulatory NMP Compliance Summary (Official Iowa DNR Rule)

*Governing Authority: Iowa Administrative Code (IAC) 567 Chapter 65 & Iowa Code § 459.*

```
+-----------------------------------------------------------------------------------+
|                  OFFICIAL IOWA DNR MANURE MANAGEMENT PLAN (MMP) RULES             |
+-----------------------------------------------------------------------------------+
| Subject Entity Trigger    | Confinement livestock operations > 500 Animal Units (AU)|
| Synthetic NMP Threshold   | UNCONFIGURED / DISABLED for cash-grain farms under IA law|
| Annual Filing Deadline    | Mandatory annual update filed by original anniversary date|
| Mandatory Record Keeping  | Keep application, yield, and soil test logs for 5 YEARS |
| Enforcement Consequences  | DNR Administrative orders + civil penalties up to $5,000/day|
| Annual Compliance Fee     | $0.15 per Animal Unit (Minimum $15.00, Maximum $500.00)   |
+-----------------------------------------------------------------------------------+

```

### Engine Architectural Separation

In accordance with your benchmark guidelines, the engine will keep the **synthetic fertilizer NMP threshold explicitly disabled and logged as unconfigured**, while keeping **livestock manure MMP compliance enforcement fully active** under IAC 567 Chapter 65 parameters.