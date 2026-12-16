import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Standard-flag-neutrality farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): season setup's Rules card, the Standard
 * badge on the season summary, the Comparability receipt, the Farm map's "no
 * zones in Standard" note and the Season report's Ruleset evidence card.
 *
 * Analysis (Needs core work): the engine now has a single realism_v1 ruleset
 * and no Standard mode or flag model to be neutral about, so the Rules card,
 * explicit-flag toggle, comparability receipt and fingerprint comparison
 * cannot be built from the current run surface; only a ruleset badge and a
 * post-hoc mixed-ruleset warning exist.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/07-standard-flag-neutrality-farmer):
 * partially ready; findings 2 medium, 2 low - the spatial flags are hashed but
 * have no physics consumer (M1), no public surface can pass them (M2), the
 * session entry path changes the hash with no NAV change (L1).
 */
const prompt = loadPrompt('extra-prompts/spatial/07-standard-flag-neutrality-farmer.md');

/** The setup screen, before any season starts. */
async function setup(page: Page): Promise<void> {
  await page.goto('/game');
  await expect(
    page.getByRole('heading', { name: 'Run a farm for a year.' }),
  ).toBeVisible();
}

/** The HUD's Run details disclosure, where the ruleset badge lives. */
async function runDetails(page: Page) {
  await page.locator('summary', { hasText: 'Run details' }).click();
  return page.locator('details').filter({ hasText: 'Run details' }).first();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Explicit Standard flags resolve to the same settings as the implicit default, shown before start.', async ({
    page,
  }) => {
    await setup(page);
    // The whole configuration surface is the start form: name, farmer,
    // horizon, seed and blind seed.
    await expect(page.getByLabel('Farm name')).toBeEditable();
    await expect(page.getByLabel('Farmer name')).toBeEditable();
    await page.getByText('Starting conditions').click();
    await expect(page.getByLabel('Horizon (days)')).toHaveValue('365');
    await expect(page.getByLabel('Seed', { exact: true })).toHaveValue('');
    // Engine authority (stage 1): the resolved ruleset is published on the
    // session, and it is the single realism_v1 ruleset - there is no flag
    // surface to resolve a Standard variant from.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const detail = await sessionDetail(page.request, sessionId);
      const session = detail.context?.session as unknown as
        | { rulesetId?: string }
        | undefined;
      expect(
        session?.rulesetId,
        'the session resolves the one ruleset',
      ).toBe('realism_v1');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: M2 (no public surface to pass spatial flags) - CreateSessionRequest carries no ruleset, difficulty or spatial field and RulesetId is the single literal realism_v1, so an explicit Standard flag cannot resolve to anything before Start',
    );
    await expect(page.getByRole('radio', { name: /^Standard/ })).toBeVisible();
    await expect(page.getByText(/Zones:\s*off/)).toBeVisible();
  });

  test('The season fingerprint is identical with and without explicit Standard flags.', async ({
    page,
  }) => {
    await startFarm(page);
    const details = await runDetails(page);
    // The only ruleset readout is the raw id badge; no fingerprint exists.
    await expect(details.getByText(/realism_v1/).first()).toBeVisible();
    test.fail(
      true,
      'gap: M2 and M1 - no season fingerprint is projected (TurnContext.session publishes rulesetId, difficulty, observability and catalogHash only), and the inert spatial flags are hashed: gridEnabled:false changes stateHash while the grid tick keeps running',
    );
    await expect(page.getByText(/fingerprint/i)).toBeVisible();
  });

  test('No zone or cell overlay appears in a Standard season, and the reason is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const board = page.getByRole('region', { name: 'Farmstead' });
    await expect(board).toBeVisible();
    // The board is a card grid: it has no zone layer and no Layers control.
    await expect(page.getByRole('button', { name: /^Layers/ })).toHaveCount(0);
    test.fail(
      true,
      'gap: M1 and stage 5 - the flags do not gate physics (gridTickEnabled checks only gridRef + zones), the only ruleset is realism_v1, FarmBoard has no zone layer and no ruleset note, so "zones and cells are not simulated here" can neither be exercised nor explained',
    );
    await expect(
      board.getByText(/Zones and cells are not simulated here/),
    ).toBeVisible();
  });

  test('A Realism-only option is disabled with a reason under Standard.', async ({
    page,
  }) => {
    await setup(page);
    await page.getByText('Starting conditions').click();
    // Nothing on setup is scoped to a ruleset: the fields are plain inputs.
    await expect(page.getByLabel('Horizon (days)')).toBeEnabled();
    await expect(page.getByText(/Realism-only/)).toHaveCount(0);
    test.fail(
      true,
      'gap: M2 - the Guided Farm has no Standard/Realism ruleset picker, so no Realism-only control exists to be disabled with "This option is Realism-only and will not apply in Standard"',
    );
    await expect(
      page.getByText(/Realism-only and will not apply in Standard/),
    ).toBeVisible();
  });

  test('Equal NAV with different fingerprints is shown as two distinct facts.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/net worth \$/).first()).toBeVisible();
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'NAV residual' })).toBeVisible();
    await expect(
      office.getByText(/Opening NAV and a list of settled deltas are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 and M1/L1 - only one NAV value is shown; Compare pairs NAV and cash by day but carries no fingerprint column, and equal NAV can hide hash drift from the inert spatial flags or the session entry stamp',
    );
    await expect(
      office.getByText(/equal NAV does not prove an equal run/),
    ).toBeVisible();
  });

  test('An unknown ruleset is rejected with the valid choices.', async ({
    page,
  }) => {
    await setup(page);
    await expect(page.getByLabel('Farm name')).toBeEditable();
    // There is no ruleset input at all, so nothing can be typed and rejected.
    await expect(page.getByLabel(/ruleset/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: stage 2 - there is no ruleset input to reject; parseRulesetId does not exist, the type admits one value (realism_v1) and the invariant rejects any other persisted value, so no valid-choices list can be shown',
    );
    await expect(page.getByText(/Unknown ruleset/)).toBeVisible();
    await expect(page.getByRole('listbox', { name: /ruleset/i })).toBeVisible();
  });

  test('Every resolved setting is a labelled control with its value, source and units; the ruleset is a radio card, never a free-text id.', async ({
    page,
  }) => {
    await setup(page);
    await page.getByText('Starting conditions').click();
    // The controls that do exist are labelled, with defaults.
    await expect(page.getByLabel('Horizon (days)')).toHaveValue('365');
    await expect(page.getByLabel('Seed', { exact: true })).toHaveAttribute(
      'type',
      'text',
    );
    await expect(
      page.getByRole('radio', { name: /Standard|Realism|ruleset/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: stage 1 - setup shows no resolved-settings list with a value, source (default or explicit) and unit per setting, and there is no ruleset radio card - only Farm name, Farmer name, Horizon and Seed inputs',
    );
    await expect(page.getByRole('radio', { name: /^Standard/ })).toBeVisible();
    await expect(page.getByText(/source: default/).first()).toBeVisible();
  });

  test('The receipt (resolved ruleset, fingerprint, matches-default stamp) is visible before Start and remains as the season summary receipt.', async ({
    page,
  }) => {
    await setup(page);
    await expect(page.getByRole('button', { name: 'Start farming' })).toBeVisible();
    test.fail(
      true,
      'gap: no comparability receipt is shown before Start, and a started season keeps none - the closest artifact is the copyable catalog pin chip in Run details',
    );
    await expect(page.getByText(/matches default/i)).toBeVisible();
  });

  test('No internal flag name or ruleset id appears on the card; explicit flags read as plain sentences.', async ({
    page,
  }) => {
    await startFarm(page);
    const details = await runDetails(page);
    await expect(details.getByText(/realism_v1/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the only ruleset readout is the raw id badge "realism_v1 · standard" in Run details; there is no Rules card and no flag written as a plain sentence',
    );
    await expect(details.getByText(/realism_v1/)).toHaveCount(0);
    await expect(page.getByText(/physics settings for the season/)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the switches are 44 px targets, and axe is clean on setup.', async ({
    page,
  }) => {
    await setup(page);
    test.fail(
      true,
      'gap: setup has no rules switches at all, so the 44 px switch target cannot be checked',
    );
    await noOverflow360(page);
    await axeClean(page);
    const switches = page.getByRole('switch');
    await expect(switches.first()).toBeVisible();
    const heights = await switches.evaluateAll((all) =>
      all.map((element) => Math.round(element.getBoundingClientRect().height)),
    );
    expect(
      heights.filter((height) => height < 44),
      'every switch is a 44 px target',
    ).toEqual([]);
  });

  test('A test names the behaviour: toggling every explicit Standard flag leaves the fingerprint unchanged and the receipt says "matches default".', async ({
    page,
  }) => {
    await setup(page);
    await expect(page.getByLabel('Farm name')).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 - there are no explicit Standard flags to toggle and no fingerprint is shown before or after a toggle; only resolveSpatialConfig({ cellM: 1, zonesEnabled: true, gridEnabled: true }) is provably neutral from code',
    );
    const switches = page.getByRole('switch');
    for (const entry of await switches.all()) await entry.click();
    await expect(page.getByText(/matches default/i)).toBeVisible();
  });
});
