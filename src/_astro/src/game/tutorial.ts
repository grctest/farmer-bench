import type { JsonValue, UnknownRecord } from 'type-fest';
import type { TurnContext } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Tutorial objectives]]
export interface ObjectiveProgress {
  readonly planted: boolean;
  readonly tended: boolean;
  readonly harvested: boolean;
  readonly sold: boolean;
  /** A species chore such as an egg collection or a guardian-dog walk. */
  readonly chored: boolean;
  /** A beneficial release planned and submitted from the Pest desk. */
  readonly released: boolean;
  /** A wildlife scouting visit that activates the damage model. */
  readonly scouted: boolean;
  /** A hive inspection, treatment or split. */
  readonly bees: boolean;
  /** A fish pond harvested into a saleable lot. */
  readonly pond: boolean;
  /** An irrigation pass submitted from a field. */
  readonly irrigated: boolean;
  /** A paddock grazed from the grazing tool. */
  readonly grazed: boolean;
  /** A disaster incident response submitted from the Disaster desk. */
  readonly responded: boolean;
  /** A cut-flower lot moved into cooler holding. */
  readonly cooled: boolean;
  /** An EQIP cost-share preapproval submitted from the Programs desk. */
  readonly eqip: boolean;
  /** A biogas digester built from the energy actions. */
  readonly digester: boolean;
  /** A machine bought from the dealer (first row-crop tractor). */
  readonly tractor: boolean;
  /** The variety ranking was opened to compare seed varieties. */
  readonly varietyCompared: boolean;
  /** A crop was planted with a population rate set. */
  readonly populationSet: boolean;
}

export interface GameObjective {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly done: boolean;
  /** Guided action that completes this objective, when one exists. */
  readonly actionId?: string;
}

const EMPTY_PROGRESS: ObjectiveProgress = {
  planted: false,
  tended: false,
  harvested: false,
  sold: false,
  chored: false,
  released: false,
  scouted: false,
  bees: false,
  pond: false,
  irrigated: false,
  grazed: false,
  responded: false,
  cooled: false,
  eqip: false,
  digester: false,
  tractor: false,
  varietyCompared: false,
  populationSet: false,
};

function storageKey(sessionId: string): string {
  return `farmbench:game:progress:${sessionId}`;
}

export function readProgress(sessionId: string): ObjectiveProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    if (raw === null) return EMPTY_PROGRESS;
    const parsed: JsonValue = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_PROGRESS;
    const record = parsed as UnknownRecord;
    return {
      planted: record['planted'] === true,
      tended: record['tended'] === true,
      harvested: record['harvested'] === true,
      sold: record['sold'] === true,
      chored: record['chored'] === true,
      released: record['released'] === true,
      scouted: record['scouted'] === true,
      bees: record['bees'] === true,
      pond: record['pond'] === true,
      irrigated: record['irrigated'] === true,
      grazed: record['grazed'] === true,
      responded: record['responded'] === true,
      cooled: record['cooled'] === true,
      eqip: record['eqip'] === true,
      digester: record['digester'] === true,
      tractor: record['tractor'] === true,
      varietyCompared: record['varietyCompared'] === true,
      populationSet: record['populationSet'] === true,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordProgress(
  sessionId: string,
  actionId: string,
): ObjectiveProgress {
  const current = readProgress(sessionId);
  const next: ObjectiveProgress = {
    planted: current.planted || actionId === 'plant',
    tended:
      current.tended ||
      ['feed', 'water', 'treat', 'collect'].includes(actionId),
    harvested: current.harvested || actionId === 'harvest',
    sold: current.sold || actionId === 'sell',
    chored: current.chored || actionId === 'species-chore',
    released: current.released || actionId === 'release-beneficials',
    scouted: current.scouted || actionId === 'scout-wildlife',
    bees: current.bees || actionId === 'manage-bees',
    pond: current.pond || actionId === 'harvest-fish-pond',
    irrigated: current.irrigated || actionId === 'irrigate',
    grazed: current.grazed || actionId === 'pasture-graze',
    responded: current.responded || actionId === 'respond-incident',
    cooled: current.cooled || actionId === 'hold-flowers',
    eqip:
      current.eqip ||
      actionId === 'tool:apply_eqip_preapproval' ||
      actionId === 'apply_eqip_preapproval',
    digester: current.digester || actionId === 'digester',
    tractor: current.tractor || actionId === 'buy-machine',
    varietyCompared: current.varietyCompared || actionId === 'variety-ranking',
    populationSet: current.populationSet || actionId === 'plant',
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(sessionId), JSON.stringify(next));
    } catch {
      // objectives are a convenience; storage failure is non-fatal
    }
  }
  return next;
}

export function buildObjectives(
  context: TurnContext | undefined,
  progress: ObjectiveProgress,
): GameObjective[] {
  const day = context?.session.day ?? 0;
  return [
    {
      id: 'plant',
      label: 'Plant a crop',
      hint: 'Choose a field, then Plant a crop.',
      done: progress.planted,
      actionId: 'plant',
    },
    {
      id: 'tend',
      label: 'Tend an animal',
      hint: 'Feed, water, treat, or collect from a herd.',
      done: progress.tended,
      actionId: 'feed',
    },
    {
      id: 'harvest',
      label: 'Harvest a crop',
      hint: 'Harvest a mature field.',
      done: progress.harvested,
      actionId: 'harvest',
    },
    {
      id: 'sell',
      label: 'Sell something',
      hint: 'Turn a harvest into cash.',
      done: progress.sold,
      actionId: 'sell',
    },
    {
      id: 'chore',
      label: 'Run a species chore',
      hint: 'Collect eggs, walk the dogs or check a brooder from the Animals desk.',
      done: progress.chored,
      actionId: 'species-chore',
    },
    {
      id: 'bees',
      label: 'Check the hives',
      hint: 'Inspect, feed or treat a hive from the Apiary desk.',
      done: progress.bees,
      actionId: 'manage-bees',
    },
    {
      id: 'scout-wildlife',
      label: 'Scout the wildlife',
      hint: 'Scout a field from the Pest desk to activate the wildlife damage model.',
      done: progress.scouted,
      actionId: 'scout-wildlife',
    },
    {
      id: 'release',
      label: 'Release a beneficial',
      hint: 'Plan a release from the Pest desk while a pest is present.',
      done: progress.released,
      actionId: 'release-beneficials',
    },
    {
      id: 'biodiversity',
      label: 'Support biodiversity',
      hint: 'Release a beneficial from the Pest desk so habitat supports the crop.',
      done: progress.released,
      actionId: 'release-beneficials',
    },
    {
      id: 'pond',
      label: 'Harvest a fish pond',
      hint: 'Harvest a mature pond from the Animals desk into a fish lot.',
      done: progress.pond,
      actionId: 'harvest-fish-pond',
    },
    {
      id: 'irrigate',
      label: 'Irrigate a field',
      hint: 'Run an irrigation pass from a field with a working water right.',
      done: progress.irrigated,
      actionId: 'irrigate',
    },
    {
      id: 'graze',
      label: 'Graze a paddock',
      hint: 'Move the herd onto a paddock with enough residual height and rest days.',
      done: progress.grazed,
      actionId: 'pasture-graze',
    },
    {
      id: 'disaster',
      label: 'Respond to a disaster incident',
      hint: 'Open the Disaster desk and take one playbook action on an open incident.',
      done: progress.responded,
      actionId: 'respond-incident',
    },
    {
      id: 'cold-chain',
      label: 'Hold cut flowers in the cooler',
      hint: 'Cut a bloom bunch, then move it into cooler holding from the Florist bench.',
      done: progress.cooled,
      actionId: 'hold-flowers',
    },
    {
      id: 'eqip',
      label: 'Apply for EQIP cost-share',
      hint: 'File an EQIP preapproval from the Programs desk before starting the practice.',
      done: progress.eqip,
      actionId: 'tool:apply_eqip_preapproval',
    },
    {
      id: 'energy',
      label: 'Build a biogas digester',
      hint: 'Install a digester from the energy actions to turn waste into biogas.',
      done: progress.digester,
      actionId: 'digester',
    },
    {
      id: 'tractor',
      label: 'Get a row-crop tractor',
      hint: 'Buy a tractor from the machinery dealer, then assign it to a field pass.',
      done: progress.tractor,
      actionId: 'buy-machine',
    },
    {
      id: 'variety-compare',
      label: 'Compare seed varieties',
      hint: 'Open the seed variety ranking to compare yield potential, disease and seed cost.',
      done: progress.varietyCompared,
      actionId: 'variety-ranking',
    },
    {
      id: 'population',
      label: 'Set a planting population',
      hint: 'Plant a crop with a target population rate inside the crop band.',
      done: progress.populationSet,
      actionId: 'plant',
    },
    {
      id: 'day7',
      label: 'Reach day 7',
      hint: 'Keep the farm running for a week.',
      done: day >= 7,
    },
  ];
}
