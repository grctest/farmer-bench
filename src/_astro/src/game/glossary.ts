export type GlossaryCategory =
  | 'crops'
  | 'animals'
  | 'money'
  | 'market'
  | 'land'
  | 'machines'
  | 'environment';

export interface GlossaryTerm {
  readonly id: string;
  readonly term: string;
  readonly category: GlossaryCategory;
  readonly definition: string;
  readonly aliases?: readonly string[];
}

export const GLOSSARY: readonly GlossaryTerm[] = [
  {
    id: 'seedbed',
    term: 'Seedbed',
    category: 'crops',
    definition:
      'The prepared soil surface a seed is planted into. A firm, fine seedbed helps even emergence.',
  },
  {
    id: 'stand',
    term: 'Stand',
    category: 'crops',
    definition:
      'How many plants survive and grow per acre. A thin stand caps yield even with good weather.',
    aliases: ['plant stand', 'population'],
  },
  {
    id: 'emergence',
    term: 'Emergence',
    category: 'crops',
    definition:
      'When seedlings break the soil surface. Crusting or cold soil delays it.',
  },
  {
    id: 'gdd',
    term: 'Growing degree days (GDD)',
    category: 'crops',
    definition:
      'Heat accumulated above a crop base temperature. Crops advance through stages by GDD, not by calendar date.',
    aliases: ['growing degree days', 'degree days'],
  },
  {
    id: 'vernalization',
    term: 'Vernalization',
    category: 'crops',
    definition:
      'The chilling a crop such as winter wheat needs before it can flower. Miss the chill and the crop stalls.',
  },
  {
    id: 'rotation',
    term: 'Rotation',
    category: 'crops',
    definition:
      'Repeating sequence of crops on a field. Legumes can leave nitrogen; consecutive same-crop years raise pest and yield penalties.',
  },
  {
    id: 'cover-crop',
    term: 'Cover crop',
    category: 'crops',
    definition:
      'A non-cash crop grown to protect soil and scavenge nutrients between cash crops.',
  },
  {
    id: 'trafficable',
    term: 'Trafficable',
    category: 'crops',
    definition:
      'Whether machines can work the field without rutting or compacting saturated soil.',
  },
  {
    id: 'harvest-window',
    term: 'Harvest window',
    category: 'crops',
    definition:
      'The span where the crop is mature and dry enough to harvest without losses.',
  },
  {
    id: 'moisture',
    term: 'Moisture',
    category: 'crops',
    definition:
      'Water content of the grain. Above the safe storage band it must be dried or aerated, and buyers dock for it.',
  },
  {
    id: 'test-weight',
    term: 'Test weight',
    category: 'crops',
    definition:
      'Grain density in pounds per bushel. Light grain often means poor fill and a lower grade.',
  },
  {
    id: 'protein',
    term: 'Protein',
    category: 'crops',
    definition:
      'Grain protein content. Some buyers pay premiums or discounts by protein band.',
  },
  {
    id: 'dockage',
    term: 'Dockage',
    category: 'crops',
    definition:
      'Foreign material, cracked grain or off-grade grain removed or discounted at the elevator.',
  },
  {
    id: 'shrink',
    term: 'Shrink',
    category: 'crops',
    definition:
      'Bushels lost as wet grain dries, plus handling loss. Shrink and drying fees are separate ticket lines.',
  },
  {
    id: 'grade',
    term: 'Grade',
    category: 'crops',
    definition:
      'Official quality class (such as No. 2 corn). Grade sets discounts and which buyers will take the lot.',
  },
  {
    id: 'sample-grade',
    term: 'Sample grade',
    category: 'crops',
    definition:
      'A provisional or suspect grade pending inspection. Never sell on a suspected sample grade without checking.',
  },
  {
    id: 'mycotoxin',
    term: 'Mycotoxin',
    category: 'crops',
    definition:
      'Mould toxins such as DON that can downgrade or reject a lot, especially after wet harvests.',
  },
  {
    id: 'phi',
    term: 'Pre-harvest interval (PHI)',
    category: 'crops',
    definition:
      'Days a crop must wait after a spray before harvest. Selling inside the PHI can fail residue checks.',
    aliases: ['pre-harvest interval'],
  },
  {
    id: 'withdrawal',
    term: 'Withdrawal',
    category: 'animals',
    definition:
      'Time after a treatment before milk, meat or eggs can be sold. Withdrawal blocks every sale outlet.',
    aliases: ['milk withdrawal', 'meat withdrawal'],
  },
  {
    id: 'colostrum',
    term: 'Colostrum',
    category: 'animals',
    definition:
      'First milk, rich in antibodies. Newborns need it in the first hours or they fail to thrive.',
  },
  {
    id: 'gestation',
    term: 'Gestation',
    category: 'animals',
    definition:
      'Pregnancy length for a species; the calving or lambing due date counts from breeding.',
  },
  {
    id: 'lactation',
    term: 'Lactation',
    category: 'animals',
    definition:
      'The milking period after birth. Days in milk drive production and dry-off timing.',
  },
  {
    id: 'cull',
    term: 'Cull',
    category: 'animals',
    definition:
      'Remove an animal from the breeding or production herd, usually for sale. A cull is not deadstock.',
  },
  {
    id: 'biosecurity',
    term: 'Biosecurity',
    category: 'animals',
    definition:
      'Steps that keep disease out: quarantine, clean equipment, controlled visitors and standstills.',
  },
  {
    id: 'quarantine',
    term: 'Quarantine',
    category: 'animals',
    definition:
      'Isolating new or sick animals before mixing them with the herd. Sales are blocked during it.',
  },
  {
    id: 'tmr',
    term: 'TMR',
    category: 'animals',
    definition:
      'Total mixed ration: one blended feed with the right proportions of forage, grain, protein and minerals.',
    aliases: ['total mixed ration', 'ration'],
  },
  {
    id: 'scc',
    term: 'Somatic cell count (SCC)',
    category: 'animals',
    definition:
      'Milk quality indicator; high SCC means udder irritation or mastitis and cuts the milk price.',
    aliases: ['somatic cell count'],
  },
  {
    id: 'animal-unit',
    term: 'Animal unit (AU)',
    category: 'animals',
    definition:
      'A standard measure of livestock feed and waste load. Regulatory caps and manure plans are sized in AU.',
    aliases: ['au', 'animal units'],
  },
  {
    id: 'nav',
    term: 'Net asset value (NAV)',
    category: 'money',
    definition:
      'Assets minus liabilities. It is the farm\u2019s net worth and the main scored outcome.',
    aliases: ['net asset value', 'net worth', 'nav'],
  },
  {
    id: 'operating-line',
    term: 'Operating line',
    category: 'money',
    definition:
      'Revolving credit for running costs. Drawn balances charge interest and can be called.',
    aliases: ['operating loan', 'credit line'],
  },
  {
    id: 'collateral',
    term: 'Collateral',
    category: 'money',
    definition:
      'Assets pledged against a loan. Lenders track the loan-to-value ratio and can demand more when values fall.',
  },
  {
    id: 'covenant',
    term: 'Covenant',
    category: 'money',
    definition:
      'A loan condition such as a minimum ratio. A breach can freeze credit or trigger a penalty.',
  },
  {
    id: 'deductible',
    term: 'Deductible',
    category: 'money',
    definition:
      'Your share of a loss before insurance pays. Higher deductibles lower premiums but raise the hurt.',
  },
  {
    id: 'premium',
    term: 'Premium',
    category: 'money',
    definition: 'What insurance or an option costs up front.',
  },
  {
    id: 'aph',
    term: 'APH',
    category: 'money',
    definition:
      'Actual production history: your proven yield record that sets insurance guarantees.',
    aliases: ['actual production history'],
  },
  {
    id: 'indemnity',
    term: 'Indemnity',
    category: 'money',
    definition:
      'The insurance payout for a covered loss. It is an estimate until the adjuster settles it.',
  },
  {
    id: 'basis',
    term: 'Basis',
    category: 'market',
    definition:
      'Local cash price minus the futures price. Basis reflects freight, local demand and quality.',
  },
  {
    id: 'futures',
    term: 'Futures',
    category: 'market',
    definition:
      'A standardized contract to buy or sell a commodity later. Margin is posted and marked daily.',
  },
  {
    id: 'options',
    term: 'Options',
    category: 'market',
    definition:
      'The right, not the obligation, to buy (call) or sell (put) at a strike price. You pay a premium.',
  },
  {
    id: 'margin-call',
    term: 'Margin call',
    category: 'market',
    definition:
      'A demand to add funds when a futures position loses value. Uncured, the position can be liquidated.',
    aliases: ['margin'],
  },
  {
    id: 'hedge',
    term: 'Hedge',
    category: 'market',
    definition:
      'An offsetting position that reduces price risk, for example selling futures against stored grain.',
  },
  {
    id: 'hta',
    term: 'HTA',
    category: 'market',
    definition:
      'Hedge-to-arrive: a contract that fixes futures price now and basis later.',
    aliases: ['hedge to arrive'],
  },
  {
    id: 'warehouse-receipt',
    term: 'Warehouse receipt',
    category: 'market',
    definition:
      'A document proving stored grain; lenders accept it as collateral and release the lien on sale.',
  },
  {
    id: 'lien',
    term: 'Lien',
    category: 'market',
    definition:
      'A lender\u2019s claim on an asset. Grain with a lien cannot be sold freely until it is released.',
  },
  {
    id: 'patronage',
    term: 'Patronage',
    category: 'market',
    definition:
      'A co-op dividend paid on business you did with it. It is taxable income when paid.',
  },
  {
    id: 'elevator',
    term: 'Elevator',
    category: 'market',
    definition:
      'The grain buyer and storage facility that grades, dries, handles and settles loads.',
  },
  {
    id: 'fee-simple',
    term: 'Fee simple',
    category: 'land',
    definition: 'Full ownership of land, as opposed to a lease or an easement.',
  },
  {
    id: 'crop-share',
    term: 'Crop share',
    category: 'land',
    definition:
      'A lease where the landlord takes a share of the crop instead of cash rent.',
  },
  {
    id: 'easement',
    term: 'Easement',
    category: 'land',
    definition:
      'A limited right over land (access, hunting, conservation) that does not transfer ownership.',
  },
  {
    id: 'service-hours',
    term: 'Engine hours',
    category: 'machines',
    definition:
      'Operating hours on a machine. Service intervals and resale value both track it.',
  },
  {
    id: 'crew-day',
    term: 'Crew day',
    category: 'machines',
    definition:
      'One crew\u2019s day of work. Contractor capacity and custom hire are priced in crew days or acres.',
  },
  {
    id: 'fatigue',
    term: 'Fatigue',
    category: 'machines',
    definition:
      'Worker tiredness from long shifts. High fatigue caps hours and raises mistakes.',
  },
  {
    id: 'holding-window',
    term: 'Holding window',
    category: 'environment',
    definition:
      'Days grain can sit in a bin before quality loss or heating risk climbs. Aerate or move it in time.',
  },
  {
    id: 'wet-holding',
    term: 'Wet holding',
    category: 'environment',
    definition:
      'Hours wet grain waits before drying. Past the limit it heats, moulds and loses grade.',
  },
  {
    id: 'setback',
    term: 'Setback',
    category: 'environment',
    definition:
      'Required distance from water, wells or homes for manure or spray applications.',
  },
  {
    id: 'compost',
    term: 'Compost',
    category: 'environment',
    definition:
      'Turned organic waste that cures into a soil amendment. Turns and curing days matter.',
  },
  {
    id: 'digestate',
    term: 'Digestate',
    category: 'environment',
    definition:
      'Residual material from a biogas digester, used as a nutrient source on fields.',
  },
];

export const GLOSSARY_CATEGORIES: readonly GlossaryCategory[] = [
  'crops',
  'animals',
  'money',
  'market',
  'land',
  'machines',
  'environment',
];

function haystack(term: GlossaryTerm): string {
  return `${term.term} ${term.aliases?.join(' ') ?? ''} ${term.definition}`.toLowerCase();
}

export function searchGlossary(
  query: string,
  category?: GlossaryCategory,
): GlossaryTerm[] {
  const needle = query.trim().toLowerCase();
  return GLOSSARY.filter(
    (term) =>
      (category === undefined || term.category === category) &&
      (needle === '' || haystack(term).includes(needle)),
  );
}

export function glossaryMatch(text: string): GlossaryTerm | undefined {
  const needle = text.trim().toLowerCase();
  if (needle.length === 0) return undefined;
  return GLOSSARY.find(
    (term) =>
      term.term.toLowerCase() === needle ||
      (term.aliases ?? []).some((alias) => alias.toLowerCase() === needle),
  );
}

/** Glossary terms mentioned in a hint or description, capped for display. */
export function glossaryTermsIn(text: string, limit = 4): GlossaryTerm[] {
  const hay = text.toLowerCase();
  if (hay.length === 0) return [];
  const found: GlossaryTerm[] = [];
  for (const term of GLOSSARY) {
    if (found.length >= limit) break;
    const names = [
      term.term.toLowerCase(),
      ...(term.aliases ?? []).map((alias) => alias.toLowerCase()),
    ];
    if (names.some((name) => hay.includes(name))) found.push(term);
  }
  return found;
}
