import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  beneficialCatalogue,
  beneficialComparison,
  beneficialPlanner,
  beneficialRelease,
  efficacyHonesty,
  pestGroups,
  plantBackGate,
  plantBackWindow,
  protectionCompare,
  protectionLabelCatalog,
  protectionReadouts,
  type ResistanceBand,
  type ResistanceHistoryEntry,
  resistanceAdvice,
  resistanceHistory,
  resistancePrograms,
  resistanceRisk,
  thresholdStatus,
  weedScreens,
  weedStageStep,
  wildlifeBreakEvenCentsPerAcre,
  wildlifeCatalogue,
  wildlifeControls,
  wildlifeFieldChips,
  wildlifeSpeciesCards,
} from '../src/game/pest-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#pest-plan]]
function record(
  kind: string,
  id: string,
  fields?: Readonly<Record<string, string | number | boolean>>,
): EntityRecordView {
  return fields === undefined ? { kind, id } : { kind, id, fields };
}

describe('pest groups', () => {
  test('groups pest-domain records by kind and keeps scalar fields', () => {
    const groups = pestGroups([
      record('pest', 'P-1', { pressure: 0.4, host: 'corn' }),
      record('beneficial', 'B-1', { target: 'aphid' }),
      record('scoutingObservation', 'S-1', { pressure: 0.2 }),
      record('inventory', 'I-1', { quantity: 4 }),
    ]);
    expect(groups.map((group) => group.kind)).toEqual([
      'pest',
      'beneficial',
      'pressure',
    ]);
    expect(groups[0]?.records[0]?.fields['pressure']).toBe(0.4);
  });
});

describe('threshold status', () => {
  test('flags pressure above the threshold with readable text', () => {
    const status = thresholdStatus({ pressure: 62, threshold: 55 });
    expect(status.status).toBe('above');
    expect(status.pressure).toBe(62);
    expect(status.threshold).toBe(55);
    expect(status.text).toBe('Pressure 62 is above threshold 55');
  });

  test('flags pressure near the threshold', () => {
    expect(thresholdStatus({ pressure: 48, threshold: 55 }).status).toBe(
      'near',
    );
  });

  test('flags pressure below the threshold', () => {
    expect(thresholdStatus({ pressure: 20, threshold: 55 }).status).toBe(
      'below',
    );
  });

  test('reads level and limit aliases', () => {
    expect(thresholdStatus({ level: 70, limit: 60 }).status).toBe('above');
  });

  test('returns unknown when either side is missing', () => {
    expect(thresholdStatus({}).status).toBe('unknown');
    expect(thresholdStatus({ pressure: 20 }).status).toBe('unknown');
    expect(thresholdStatus({ threshold: 20 }).status).toBe('unknown');
    expect(thresholdStatus(undefined).text).toContain('No pressure');
  });
});

describe('resistance risk', () => {
  test('counts distinct modes per target and warns from two', () => {
    const risks = resistanceRisk([
      record('spray', 'S-1', { target: 'aphid', modeOfAction: 'pyrethroid' }),
      record('spray', 'S-2', {
        target: 'aphid',
        modeOfAction: 'organophosphate',
      }),
      record('spray', 'S-3', { target: 'aphid', modeOfAction: 'pyrethroid' }),
      record('spray', 'S-4', { target: 'blight', modeOfAction: 'strobilurin' }),
    ]);
    const aphid = risks.find((risk) => risk.target === 'aphid');
    const blight = risks.find((risk) => risk.target === 'blight');
    expect(aphid?.count).toBe(2);
    expect(aphid?.warn).toBe(true);
    expect(aphid?.text).toContain('rotate');
    expect(blight?.count).toBe(1);
    expect(blight?.warn).toBe(false);
    expect(risks[0]?.target).toBe('aphid');
  });

  test('counts extra mode history for the same target', () => {
    const risks = resistanceRisk(
      [record('spray', 'S-1', { target: 'aphid', modeOfAction: 'pyrethroid' })],
      [{ target: 'aphid', mode: 'neonicotinoid' }],
    );
    expect(risks[0]?.count).toBe(2);
    expect(risks[0]?.warn).toBe(true);
  });
});

describe('resistance history', () => {
  test('groups treatments by target and counts each mode', () => {
    const history = resistanceHistory([
      record('spray', 'S-1', {
        target: 'aphid',
        modeOfAction: 'pyrethroid',
        day: 10,
      }),
      record('spray', 'S-2', {
        target: 'aphid',
        modeOfAction: 'pyrethroid',
        day: 14,
      }),
      record('spray', 'S-3', {
        target: 'aphid',
        modeOfAction: 'neonicotinoid',
        day: 12,
      }),
      record('spray', 'S-4', { target: 'blight', modeOfAction: 'strobilurin' }),
      record('inventory', 'I-1', { productId: 'seed', crop: 'corn' }),
    ]);
    expect(history.map((entry) => entry.target)).toEqual(['aphid', 'blight']);
    const aphid = history[0];
    expect(aphid?.distinctModes).toBe(2);
    expect(aphid?.risk).toBe('watch');
    expect(aphid?.modes).toEqual([
      { mode: 'pyrethroid', count: 2, lastDay: 14 },
      { mode: 'neonicotinoid', count: 1, lastDay: 12 },
    ]);
    expect(history[1]?.risk).toBe('low');
  });

  test('marks a mode repeated three times as high risk', () => {
    const [entry] = resistanceHistory([
      record('spray', 'S-1', { target: 'mite', mode: 'abamectin', day: 3 }),
      record('spray', 'S-2', { target: 'mite', mode: 'abamectin', day: 5 }),
      record('spray', 'S-3', { target: 'mite', mode: 'abamectin', day: 8 }),
    ]);
    expect(entry?.risk).toBe('high');
    expect(entry?.note).toContain('abamectin');
    expect(entry?.modes[0]?.lastDay).toBe(8);
  });

  test('marks two modes as watch', () => {
    const [entry] = resistanceHistory([
      record('treatment', 'T-1', { pest: 'aphid', activeIngredient: 'A' }),
      record('treatment', 'T-2', { pest: 'aphid', activeIngredient: 'B' }),
    ]);
    expect(entry?.distinctModes).toBe(2);
    expect(entry?.risk).toBe('watch');
  });

  test('gives one sentence of advice per risk band', () => {
    const entryFor = (risk: ResistanceBand): ResistanceHistoryEntry => ({
      target: 'aphid',
      modes: [{ mode: 'pyrethroid', count: risk === 'high' ? 3 : 1 }],
      distinctModes: risk === 'watch' ? 2 : 1,
      risk,
      note: '',
    });
    expect(resistanceAdvice(entryFor('high'))).toContain(
      'High resistance risk',
    );
    expect(resistanceAdvice(entryFor('watch'))).toContain('Watch resistance');
    expect(resistanceAdvice(entryFor('low'))).toContain('Low resistance risk');
  });

  test('is empty when no treatments are recorded', () => {
    expect(resistanceHistory([])).toEqual([]);
    expect(
      resistanceHistory([record('scouting', 'S-1', { pressure: 0.4 })]),
    ).toEqual([]);
  });
});

describe('beneficial releases', () => {
  test('computes the total as price per acre times acres', () => {
    const [card] = beneficialRelease([
      record('beneficialRelease', 'BR-1', {
        target: 'aphid',
        centsPerAcre: 250,
        acres: 40,
        durationDays: 12,
        status: 'active',
      }),
    ]);
    expect(card?.id).toBe('BR-1');
    expect(card?.targets).toEqual(['aphid']);
    expect(card?.centsPerAcre).toBe(250);
    expect(card?.acres).toBe(40);
    expect(card?.totalCents).toBe(10_000);
    expect(card?.durationDays).toBe(12);
    expect(card?.status).toBe('active');
  });

  test('keeps a reported total over the computed one', () => {
    const [card] = beneficialRelease([
      record('beneficial', 'BR-2', {
        centsPerAcre: 100,
        acres: 10,
        totalCents: 900,
      }),
    ]);
    expect(card?.totalCents).toBe(900);
  });

  test('reports no total when price or acres is missing', () => {
    const [card] = beneficialRelease([
      record('beneficial', 'BR-3', { centsPerAcre: 100 }),
    ]);
    expect(card?.totalCents).toBeUndefined();
  });
});

describe('wildlife controls', () => {
  test('summarizes the installed-control cap', () => {
    const summary = wildlifeControls([
      record('wildlifeControl', 'W-1', { controlId: 'fence', efficacy: 0.7 }),
      record('wildlifeControl', 'W-2', {
        controlId: 'scare',
        efficacy: 0.4,
        daysLeft: 2,
        habituated: true,
      }),
      record('wildlifeControl', 'W-3', { controlId: 'net', efficacy: 0.9 }),
      record('wildlife', 'CAP-1', { maxControls: 4 }),
    ]);
    expect(summary.rows.map((row) => row.id)).toEqual(['W-1', 'W-2', 'W-3']);
    expect(summary.used).toBe(3);
    expect(summary.cap).toBe(4);
    expect(summary.text).toBe('3 of 4');
    expect(summary.rows.find((row) => row.id === 'W-2')?.habituated).toBe(true);
    expect(summary.rows.find((row) => row.id === 'W-2')?.daysLeft).toBe(2);
  });

  test('derives days left from an expiry and today', () => {
    const summary = wildlifeControls([
      record('trap', 'W-4', { expiresDay: 30, today: 26 }),
    ]);
    expect(summary.rows[0]?.daysLeft).toBe(4);
  });

  test('has an empty summary without controls', () => {
    const summary = wildlifeControls([]);
    expect(summary.rows).toEqual([]);
    expect(summary.text).toBe('0');
  });
});

describe('plant-back window', () => {
  test('is empty when no field carries a safe-day value', () => {
    expect(plantBackWindow([])).toBeUndefined();
    expect(
      plantBackWindow([{ fieldId: 'F-1', crop: 'corn', acres: 40 }]),
    ).toBeUndefined();
  });

  test('returns the earliest direct safe day', () => {
    expect(
      plantBackWindow([
        { fieldId: 'F-1', safeDay: 12 },
        { fieldId: 'F-2', safeDay: 9 },
      ]),
    ).toEqual({ fieldId: 'F-2', safeDay: 9, basis: 'safeDay' });
  });

  test('adds plant-back days to the applied day', () => {
    expect(
      plantBackWindow([{ fieldId: 'F-1', appliedDay: 5, plantBackDays: 14 }]),
    ).toEqual({
      fieldId: 'F-1',
      safeDay: 19,
      basis: 'appliedDay + plantBackDays',
    });
  });
});


describe('beneficial planner', () => {
  const catalogue = beneficialCatalogue({
    profiles: [
      {
        id: 'lady_beetle',
        name: 'Lady beetles',
        targetPestIds: ['soybean_aphid'],
        efficacy: 0.35,
        costCentsPerAcre: 1800,
        persistenceDays: 30,
      },
      {
        id: 'lacewing',
        name: 'Green lacewings',
        targetPestIds: ['soybean_aphid', 'corn_rootworm'],
        efficacy: 0.3,
        costCentsPerAcre: 2200,
        persistenceDays: 35,
      },
      {
        id: 'parasitic_wasp',
        name: 'Parasitic wasps',
        targetPestIds: ['corn_rootworm'],
        efficacy: 0.4,
        costCentsPerAcre: 2600,
        persistenceDays: 25,
      },
    ],
    maxActivePerField: 6,
    enablingTool: 'release_beneficials',
  });

  test('reads the projected catalogue and stays empty when absent', () => {
    expect(catalogue.profiles).toHaveLength(3);
    expect(catalogue.maxActivePerField).toBe(6);
    expect(beneficialCatalogue(undefined).profiles).toEqual([]);
  });

  test('counts releases by id or target and keeps the engine cap', () => {
    const releases = beneficialRelease([
      record('beneficialRelease', 'R-1', {
        beneficialId: 'lacewing',
        target: 'soybean_aphid',
      }),
      record('beneficialRelease', 'R-2', { target: 'corn_rootworm' }),
    ]);
    const rows = beneficialPlanner(catalogue, releases);
    const lacewing = rows.find((row) => row.id === 'lacewing');
    expect(lacewing?.activeReleases).toBe(2);
    expect(lacewing?.coveredTargets).toEqual([
      'soybean_aphid',
      'corn_rootworm',
    ]);
    expect(lacewing?.cap).toBe(6);
    expect(lacewing?.capReached).toBe(false);
  });

  test('a full cap is labelled reached', () => {
    const rows = beneficialPlanner(
      { ...catalogue, maxActivePerField: 1 },
      beneficialRelease([
        record('beneficialRelease', 'R-1', { beneficialId: 'lacewing' }),
      ]),
    );
    expect(rows.find((row) => row.id === 'lacewing')?.capReached).toBe(true);
  });

  test('compares wasp and lacewing from catalogue numbers only', () => {
    const comparison = beneficialComparison(beneficialPlanner(catalogue, []));
    expect(comparison?.sharedTargets).toEqual(['corn_rootworm']);
    expect(comparison?.note).toContain('Both suppress corn_rootworm');
    expect(comparison?.note).toContain('wasp covers no distinct target');
    expect(comparison?.note).toContain('lacewing covers soybean_aphid');
    expect(comparison?.note).toContain('40% efficacy');
  });
});

describe('wildlife species cards', () => {
  const catalogue = wildlifeCatalogue({
    controls: [
      {
        id: 'deer_fence',
        name: 'Deer exclusion fence',
        targetIds: ['deer'],
        costCentsPerAcre: 5200,
        efficacy: 0.78,
        persistenceDays: 365,
        habituationPerDay: 0,
      },
      {
        id: 'repellent',
        name: 'Olfactory repellent',
        targetIds: ['deer', 'rabbit'],
        costCentsPerAcre: 900,
        efficacy: 0.38,
        persistenceDays: 30,
        habituationPerDay: 0.009,
      },
    ],
    species: [
      {
        id: 'deer',
        name: 'Deer',
        crops: ['corn', 'soybean'],
        peakDay: 210,
        spreadDays: 150,
        vulnerableFromDay: 0,
        vulnerableToDay: 365,
        damagePerAnimalDay: 0.045,
        economicThreshold: 0.45,
      },
      {
        id: 'rabbit',
        name: 'Rabbits',
        crops: ['alfalfa'],
        peakDay: 60,
        spreadDays: 110,
        vulnerableFromDay: 0,
        vulnerableToDay: 90,
        damagePerAnimalDay: 0.035,
        economicThreshold: 0.5,
      },
    ],
    maxControlsPerField: 4,
    maxDamageShare: 0.18,
    cropValueCentsPerAcre: 100_000,
  });

  test('a species card carries season, threshold, cap and its controls', () => {
    const cards = wildlifeSpeciesCards(catalogue, [], 210);
    const deer = cards.find((card) => card.id === 'deer');
    expect(deer?.inSeason).toBe(true);
    expect(deer?.seasonSummary).toContain('Peak day 210');
    expect(deer?.economicThreshold).toBe(0.45);
    expect(deer?.maxDamageShare).toBe(0.18);
    expect(deer?.cap).toBe(4);
    expect(deer?.controls.map((control) => control.id)).toEqual([
      'deer_fence',
      'repellent',
    ]);
    const rabbit = cards.find((card) => card.id === 'rabbit');
    expect(rabbit?.inSeason).toBe(false);
    expect(rabbit?.seasonSummary).toContain('Outside the vulnerable window');
  });

  test('installed controls join their species card and fill the cap', () => {
    const cards = wildlifeSpeciesCards(
      { ...catalogue, maxControlsPerField: 1 },
      [record('wildlifeControl', 'W-1', { control: 'deer_fence' })],
      10,
    );
    const deer = cards.find((card) => card.id === 'deer');
    expect(deer?.installed.map((row) => row.id)).toEqual(['W-1']);
    expect(deer?.capReached).toBe(true);
    expect(cards.find((card) => card.id === 'rabbit')?.installed).toEqual([]);
  });

  test('field chips keep stale observations flagged and drop absent ones', () => {
    const chips = wildlifeFieldChips([
      {
        fieldId: 'F-1',
        wildlifeObservation: {
          pressure: null,
          observationAgeDays: 41,
          confidencePct: 0,
          stale: true,
        },
      },
      { fieldId: 'F-2' },
      {
        fieldId: 'F-3',
        wildlifeObservation: {
          pressure: 0.5,
          observationAgeDays: 3,
          confidencePct: 80,
          stale: false,
          birdDamagePct: 2.5,
        },
      },
    ]);
    expect(chips.map((chip) => chip.fieldId)).toEqual(['F-1', 'F-3']);
    expect(chips[0]?.stale).toBe(true);
    expect(chips[0]?.pressure).toBeNull();
    expect(chips[1]?.birdDamagePct).toBe(2.5);
    expect(chips[1]?.confidencePct).toBe(80);
  });

  test('field chips carry per-species identity and pressure', () => {
    const chips = wildlifeFieldChips([
      {
        fieldId: 'F-1',
        wildlifeObservation: {
          pressure: 0.3,
          observationAgeDays: 0,
          confidencePct: 100,
          stale: false,
          species: [
            {
              id: 'crow',
              name: 'Crows',
              pressure: 0.2,
              vulnerableToday: false,
              damageRemaining: 1,
            },
            {
              id: 'rabbit',
              name: 'Rabbits',
              pressure: 0.25,
              vulnerableToday: true,
              damageRemaining: 0.5,
            },
          ],
        },
      },
    ]);
    expect(chips[0]?.species?.map((entry) => entry.id)).toEqual([
      'crow',
      'rabbit',
    ]);
    expect(chips[0]?.species?.[0]).toMatchObject({
      name: 'Crows',
      pressure: 0.2,
      vulnerableToday: false,
    });
    expect(chips[0]?.species?.[1]?.damageRemaining).toBe(0.5);
  });

  test('money at the break-even line is the cheapest targeting control', () => {
    expect(
      wildlifeBreakEvenCentsPerAcre([
        { costCentsPerAcre: 4200 },
        { costCentsPerAcre: 1800 },
      ]),
    ).toBe(1800);
    expect(wildlifeBreakEvenCentsPerAcre([])).toBeUndefined();
  });
});

describe('crop protection readouts', () => {
  const profile = {
    profileId: 'corn_rootworm',
    name: 'Corn rootworm',
    kind: 'insect',
    actionThreshold: 0.2,
    maxYieldLossPct: 0.25,
    provisional: false,
    treatmentCostCentsPerAcre: 2600,
    treatmentEfficacy: 0.75,
    susceptibleStages: ['vegetative', 'flowering'],
    degreeDayThreshold: 550,
  };

  test('joins the desk profile with live pressure, resistance and stage', () => {
    const [row] = protectionReadouts(
      [
        {
          fieldId: 'F-1',
          acres: 40,
          stage: 'vegetative',
          crop: { stage: 'vegetative' },
          leafWetnessHours: 14,
          pestPressure: {
            profileId: 'corn_rootworm',
            pressure: 0.3,
            degreeDayShare: 0.62,
          },
          sprayResistance: {
            sameModeResistance: 0.12,
            lastSpray: { modeOfAction: 'Group 4', day: 120 },
          },
          pollination: { bloomSprayHiveRisk: true },
        },
      ],
      [{ fieldId: 'F-1', cropId: 'corn', profiles: [profile] }],
    );
    expect(row?.pressure).toBe(0.3);
    expect(row?.degreeDayShare).toBe(0.62);
    expect(row?.resistance).toBe(0.12);
    expect(row?.lastSprayMode).toBe('Group 4');
    expect(row?.lastSprayDay).toBe(120);
    expect(row?.acres).toBe(40);
    expect(row?.stageSusceptible).toBe(true);
    expect(row?.bloomSprayHiveRisk).toBe(true);
    expect(row?.leafWetnessHours).toBe(14);
  });

  test('keeps pressure undefined when the live profile is a different pest', () => {
    const [row] = protectionReadouts(
      [
        {
          fieldId: 'F-1',
          pestPressure: { profileId: 'soybean_aphid', pressure: 0.5 },
        },
      ],
      [{ fieldId: 'F-1', profiles: [profile] }],
    );
    expect(row?.pressure).toBeUndefined();
  });
});

describe('protection compare', () => {
  test('prices spray by acre, names the efficacy gap and the resistance clock', () => {
    const [spray] = protectionCompare({
      acres: 40,
      treatmentCostCentsPerAcre: 2600,
      treatmentEfficacy: 0.75,
      maxYieldLossPct: 0.25,
      pressure: 0.2,
      resistance: 0.3,
    });
    expect(spray?.id).toBe('spray');
    expect(spray?.costPerAcreCents).toBe(2600);
    expect(spray?.costCents).toBe(104000);
    expect(spray?.efficacyPct).toBe(75);
    expect(spray?.resistance).toContain('30%');
    expect(spray?.note).toContain('25% can still arrive');
    expect(spray?.note).toContain('3.8% of the crop is preventable');
  });

  test('offers release as the resistance-safe option and wait as free', () => {
    const options = protectionCompare({
      maxYieldLossPct: 0.25,
      release: {
        name: 'Parasitic wasp',
        efficacy: 0.4,
        costCentsPerAcre: 900,
        persistenceDays: 14,
      },
    });
    const release = options.find((option) => option.id === 'release');
    const wait = options.find((option) => option.id === 'wait');
    expect(release?.label).toBe('Release Parasitic wasp');
    expect(release?.resistance).toBe('no resistance cost');
    expect(release?.note).toContain('14 day(s)');
    expect(wait?.costCents).toBeUndefined();
    expect(wait?.note).toContain('25% loss');
  });

  test('says no release profile is published instead of inventing one', () => {
    const release = protectionCompare({ maxYieldLossPct: 0.1 }).find(
      (option) => option.id === 'release',
    );
    expect(release?.note).toContain('No beneficial release profile');
    expect(release?.costCents).toBeUndefined();
  });

  test('spells out the efficacy gap', () => {
    expect(efficacyHonesty(0.75)).toContain('25%');
    expect(efficacyHonesty(undefined)).toContain('not in this view');
  });
});

describe('plant-back gate', () => {
  test('reads elapsed and required days into an open gate', () => {
    const gate = plantBackGate({
      plantBackElapsedDays: 30,
      plantBackRequiredDays: 21,
    });
    expect(gate.open).toBe(true);
    expect(gate.text).toContain('open');
  });

  test('warns while the interval is still running', () => {
    const gate = plantBackGate({
      plantBackElapsedDays: 5,
      plantBackRequiredDays: 21,
    });
    expect(gate.open).toBe(false);
    expect(gate.text).toContain('wait 16 more');
  });

  test('says so when only the requirement is published', () => {
    const gate = plantBackGate({ plantBackRequiredDays: 14 });
    expect(gate.open).toBeUndefined();
    expect(gate.text).toContain('applied day is not published');
  });

  test('does not assume the field is clear when nothing is published', () => {
    expect(plantBackGate(undefined).text).toContain('not published');
  });
});

describe('weed screen', () => {
  test('keeps the persisted seedbank apart from the advisory projection', () => {
    const [row] = weedScreens(
      [{ fieldId: 'F-1', weedStage: 'medium', weedPressure: 0.6 }],
      [
        {
          id: 'weed_projection:F-1:seedbank',
          data: {
            fieldId: 'F-1',
            persistedSeedbank: 0.42,
            projectedSeedbank: 0.38,
            forecastLabel: 'next-season forecast',
            projectionSeasons: 1,
          },
        },
        {
          id: 'weed:F-1:carryover',
          data: { fieldId: 'F-1', carryover: 0.55 },
        },
        {
          id: 'weed:F-1:resistance',
          data: { fieldId: 'F-1', resistance: 0.6 },
        },
      ],
      [record('weedPass', 'W-1', { fieldId: 'F-1' })],
    );
    expect(row?.stage).toBe('medium');
    expect(row?.pressure).toBe(0.6);
    expect(row?.persistedSeedbank).toBe(0.42);
    expect(row?.projectedSeedbank).toBe(0.38);
    expect(row?.forecastLabel).toBe('next-season forecast');
    expect(row?.carryover).toBe(0.55);
    expect(row?.resistance).toBe(0.6);
    expect(row?.passes).toBe(1);
    expect(row?.notes).toContain('1-season projection');
  });

  test('never invents a seedbank when no alert publishes one', () => {
    const [row] = weedScreens([{ fieldId: 'F-1', weedStage: 'small' }], []);
    expect(row?.persistedSeedbank).toBeUndefined();
    expect(row?.projectedSeedbank).toBeUndefined();
  });

  test('drops fields with nothing reported', () => {
    expect(weedScreens([{ fieldId: 'F-1' }], [])).toEqual([]);
  });

  test('maps the stage band to a ladder step', () => {
    expect(weedStageStep('small')).toBe(0);
    expect(weedStageStep('large')).toBe(2);
    expect(weedStageStep(undefined)).toBeUndefined();
  });
});

describe('resistance programs', () => {
  test('reads the persisted factor and the last spray per field', () => {
    const programs = resistancePrograms([
      {
        fieldId: 'F-1',
        sprayResistance: {
          sameModeResistance: 0.42,
          lastSpray: {
            productId: 'herbicide-grass',
            modeOfAction: 'Group 1',
            day: 120,
            yearIndex: 2,
          },
        },
      },
      { fieldId: 'F-2' },
      {
        fieldId: 'F-3',
        sprayResistance: { sameModeResistance: 0.7, lastSpray: null },
      },
    ]);
    expect(programs.map((program) => program.fieldId)).toEqual(['F-3', 'F-1']);
    expect(programs[1]?.resistance).toBe(0.42);
    expect(programs[1]?.lastSprayMode).toBe('Group 1');
    expect(programs[1]?.lastSprayProductId).toBe('herbicide-grass');
    expect(programs[1]?.lastSprayDay).toBe(120);
    expect(programs[1]?.lastSprayYearIndex).toBe(2);
    expect(programs[0]?.lastSprayMode).toBeUndefined();
  });

  test('never invents a factor from spray records alone', () => {
    expect(resistancePrograms([{ fieldId: 'F-1' }])).toEqual([]);
    expect(
      resistancePrograms([
        { fieldId: 'F-1', sprayResistance: { sameModeResistance: null } },
      ]),
    ).toEqual([]);
  });
});

describe('protection label catalog', () => {
  const label = {
    productId: 'herbicide-broadleaf',
    maxRateLPerAcre: 2.5,
    annualMaxRateLPerAcre: 5,
    maxWindMs: 4.5,
    maxWindMph: 10.1,
    phiDays: 30,
    reiHours: 12,
    rainfastHours: 6,
    bufferM: 15,
    plantBackDays: 14,
    stageCutoffStage: 'flowering',
    stageWindow: ['vegetative', 'flowering'],
    bloomRestricted: true,
    crops: ['soybean'],
    minTemperatureF: 40,
    maxTemperatureF: 90,
  };

  test('keeps the engine magnitudes and the stage ladder', () => {
    const catalog = protectionLabelCatalog({
      labels: [label],
      stageLadder: ['planted', 'vegetative', 'flowering'],
      reiModes: ['blocked', 'supervisor_override'],
      labelBasis: 'provisional engine label magnitudes',
    });
    expect(catalog.labels).toHaveLength(1);
    expect(catalog.labels[0]).toMatchObject({
      productId: 'herbicide-broadleaf',
      maxRateLPerAcre: 2.5,
      maxWindMph: 10.1,
      phiDays: 30,
      reiHours: 12,
      bufferM: 15,
      bloomRestricted: true,
    });
    expect(catalog.labels[0]?.stageWindow).toEqual([
      'vegetative',
      'flowering',
    ]);
    expect(catalog.stageLadder).toEqual(['planted', 'vegetative', 'flowering']);
    expect(catalog.reiModes).toContain('supervisor_override');
    expect(catalog.basis).toContain('provisional');
  });

  test('drops a row with a missing mandatory magnitude instead of zeroing it', () => {
    const catalog = protectionLabelCatalog({
      labels: [{ ...label, bufferM: undefined }],
    });
    expect(catalog.labels).toEqual([]);
    expect(catalog.stageLadder).toEqual([]);
  });

  test('handles an absent desk view', () => {
    expect(protectionLabelCatalog(undefined)).toEqual({
      labels: [],
      stageLadder: [],
      reiModes: [],
    });
  });
});
