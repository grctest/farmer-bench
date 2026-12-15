import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Harvest-logistics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Harvest desk on the farmstead map; a
 * harvest board of field cards (ready, cutting, waiting, cart assigned); a crew
 * calendar; a straw-fate drawer on each harvested field; suggestion cards
 * ("Field 3 is ripe and no cart is assigned"); journal and inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/33-harvest-logistics-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The harvest board names the bottleneck on each field and offers the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harvest board names a per-field bottleneck (waiting on a cart, crew, window) with its enabling action',
    );
    await expect(
      office.getByRole('region', { name: /^Harvest board$/ }),
    ).toBeVisible();
  });

  test('A cart assignment shows the wait it removes, or an honest "no measured effect yet" state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no cart assignment surface, so it shows neither the wait it removes nor an honest "no measured effect yet" state',
    );
    await expect(
      office.getByText(/no measured effect yet/i).first(),
    ).toBeVisible();
  });

  test('Crew bookings cannot overlap without an explicit conflict warning and a penalty preview.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no crew calendar or booking flow, so an overlap cannot be warned about or priced',
    );
    await expect(
      page.getByRole('region', { name: /^Crew calendar$/ }),
    ).toBeVisible();
  });

  test('Straw fate shows its residue consequence before commit, and says when nutrient or erosion accounting is unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no straw-fate drawer (bale, chop or graze) with its residue consequence or an unavailable-accounting note',
    );
    await expect(
      office.getByRole('region', { name: /^Straw drawer$/ }),
    ).toBeVisible();
  });

  test('The harvest ledger reconciles crew, contractor, fuel and wear against the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no harvest ledger reconciles crew, contractor, fuel and wear against journal lines',
    );
    await expect(
      page.getByRole('region', { name: /^Harvest ledger$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the board, the calendar or a booking dialog; fields, carts and crews are shown by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByLabel('Search field records')).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists raw record ids in the open (mono ids in the field records), with no board or booking dialog to name things instead',
    );
    await noEngineIds(page);
  });

  test('Every number in a booking dialog is bounded and unit-labelled (days, acres, $), and the fixed crew price is visually separated from fuel and wear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: no crew booking dialog exists, so its numbers cannot be bounded and unit-labelled, and no fixed price is separated from fuel and wear',
    );
    await expect(
      page.getByRole('region', { name: /^Crew booking dialog$/ }),
    ).toBeVisible();
  });

  test('The current cart and crew state sits next to the choice, and an "alert only" badge is never rendered as a measured percentage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cart or crew choice exists, and no "alert only" badge distinguishes an unmeasured starvation risk from a percentage',
    );
    await expect(office.getByText(/alert only/i).first()).toBeVisible();
  });

  test('A booking ends in an in-dialog receipt, and a test names it: booking an overlapping window is refused with the conflicting booking named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no crew booking or overlap refusal naming the conflicting booking, and no in-dialog receipt',
    );
    await expect(page.getByText(/conflicting booking/i).first()).toBeVisible();
  });
});
