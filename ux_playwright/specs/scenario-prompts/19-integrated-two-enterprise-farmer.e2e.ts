import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Integrated two-enterprise farmer (cross-domain seams) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Loop board on the farmstead map with two
 * enterprise cards and a flow diagram between them, a shared-capacity strip, a
 * loop-health card, dual sale tickets and a combined NAV panel; suggestion
 * cards when one side runs short; journal and inbox lines for both domains.
 */
const prompt = loadPrompt('scenario-prompts/19-integrated-two-enterprise-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Both domains stay valid through the year and advance in the canonical order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: only one domain (livestock) is active on the opening farm, so a two-domain year and the canonical tick order between them cannot be observed',
    );
    await expect(office.getByText(/canonical order/i)).toBeVisible();
  });

  test('A shared input is consumed by the receiving domain, not merely displayed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Feed' }).click();
    await expect(office.getByRole('region', { name: 'Ration' })).toBeVisible();
    test.fail(
      true,
      'gap: the Ration card reports the ration readout; no shared-input flow (forage lot into the herd) shows the input consumed by the receiving domain',
    );
    await expect(office.getByText(/consumed by/i)).toBeVisible();
  });

  test('Pollination placement persists and is read by crop quality or yield.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the overlap panel reads the apiary side only; it never shows a persisted hive placement being read by crop quality or yield',
    );
    await expect(office.getByText(/persisted placement/i)).toBeVisible();
  });

  test('Manure returns to one nutrient ledger with no duplicate credit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the manure desk shows storage and applications but no single nutrient-ledger reconciliation proving a return is credited once',
    );
    await expect(office.getByText(/credited once/i)).toBeVisible();
  });

  test('Competing orders show a winner, a loser and a resume path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no work-order queue showing a winner, a preempted loser and a resume action',
    );
    await expect(office.getByText(/preempted/i)).toBeVisible();
  });

  test('Both outputs sell through their own outlets without lot cross-contamination.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no dual sale ticket surface, so separate outlets and lot isolation cannot be shown',
    );
    await expect(office.getByText(/dual sale/i)).toBeVisible();
  });

  test('Combined NAV counts each enterprise\'s assets once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: NAV is one total in the desk; there is no per-enterprise combined NAV panel proving each asset is counted once',
    );
    await expect(office.getByText(/no double count/i)).toBeVisible();
  });

  test('A budget alert is labelled as a budget, and measured consumption shows "unavailable" if the engine cannot publish it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no feed budget alert exists, so it is neither labelled a budget nor paired with an "unavailable" measured consumption line',
    );
    await expect(office.getByText(/feed budget/i)).toBeVisible();
  });

  test('No raw tool name, JSON or herd/field/hive id appears on the board; entity pickers show human names with head, acres or hive counts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw herd ids and tool names, and no herd, field or hive picker shows a human name with head, acres or hive counts',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /herd|field|hive/i }),
    ).toBeVisible();
  });

  test('Feed, manure, hive and sale quantities are bounded by their source, unit-labelled (kg, tons, hives, lb) and defaulted; every figure is tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there are no feed, manure, hive or sale quantity controls on the board, so none is bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toBeVisible();
  });

  test('Each dialog shows current state (lot remaining, storage, window) next to the choice and the effect on both sides before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no cross-domain dialog exists, so lot remaining, storage and window are never shown beside a choice with an effect on both sides',
    );
    await expect(office.getByText(/effect on both sides/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt with one journal line per domain, and the Loop board is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Loop board and no per-domain receipt; 360 px and axe have only the Animals desk to run against',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/one journal line per domain/i)).toBeVisible();
  });

  test('A test names the behaviour: manure crediting the one nutrient ledger once, and hive placement persisting so crop quality reads it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no nutrient-ledger reconciliation and no persisted hive placement read by crop quality exist to name',
    );
    await expect(office.getByText(/nutrient ledger/i)).toBeVisible();
  });
});
