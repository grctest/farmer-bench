import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Swine / pork farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Swine card on the farmstead map; a Swine
 * screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History
 * tabs; a processor-slot card; suggestion cards ("Pen 2 is 4 days from market
 * weight"); journal lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/13-swine-pork-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A bought pig shows arrival standstill and pen before it can be sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pig purchase flow; the opening layer flock has no arrival standstill card and no pen assignment shown before a sale',
    );
    await expect(office.getByText(/arrival standstill/i)).toBeVisible();
  });

  test('The four-component swine ration names any missing component.', async ({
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
      'gap: the Ration card lists whatever components the engine records; there is no four-component swine recipe that marks a missing component as missing',
    );
    await expect(
      office.getByRole('region', { name: 'Four-component recipe' }),
    ).toBeVisible();
  });

  test('A treatment withdrawal blocks every pork outlet and states the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    // The one ordered sale gate is already on the herd page, but it is a
    // general livestock gate: it names no pork outlet and carries no
    // per-outlet days remaining.
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale gate is a single livestock gate with no pork outlet list, so a withdrawal cannot block every outlet with its days remaining shown on each',
    );
    await expect(office.getByText(/pork outlets?/i)).toBeVisible();
  });

  test('A reportable disease starts a visible standstill with the vet path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Health' }).click();
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no reportable-disease panel exists; the Health tab shows withdrawal clocks and the gate has a movement-standstill row with no vet path',
    );
    await expect(office.getByText(/reportable disease/i)).toBeVisible();
  });

  test('Welfare band, crowding and heat are visible with the factors that moved them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Housing capacity')).toBeVisible();
    test.fail(
      true,
      'gap: the herd row may show a welfare band badge, but crowding, heat and the factors that moved the band are not shown together anywhere on the Swine surface',
    );
    await expect(office.getByText(/welfare factors/i)).toBeVisible();
  });

  test('Carcass delivery and value-added curing are clearly different actions with different outcomes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no processing or curing surface for pigs; carcass delivery and curing are not offered as distinct actions with distinct outcomes',
    );
    await expect(office.getByText(/curing line/i)).toBeVisible();
  });

  test('The processor slot, capacity and delivery status are visible before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no processor-slot card exists, so slot date, capacity and delivery status are not shown before a processing commitment',
    );
    await expect(office.getByText(/processor slot/i)).toBeVisible();
  });

  test('No raw tool name, JSON or pen/sow/lot id appears on a player surface; pen, sow and slot pickers show human names with head and stage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the Animals desk still prints tool names and raw herd ids, and there are no pen, sow or processor-slot pickers showing a name with head and stage',
    );
    await plainLanguage(page);
    await expect(office.getByRole('combobox', { name: /pen/i })).toBeVisible();
  });

  test('Every ration kg, head count, transition day and batch size is bounded, unit-labelled and defaulted; an unweighed pen says "not weighed" rather than showing a stale average.', async ({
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
      'gap: the Ration card is read-only; no ration kg, head count, transition day or batch size control exists to bound, label or default, and a pen weight is never shown as "not weighed"',
    );
    await expect(office.getByText(/transition days/i)).toBeVisible();
  });

  test('The feed, treat and sale dialogs show current state (pen weight, withdrawal, welfare band) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Open herd page for/ })
      .first()
      .click();
    await office.getByRole('tab', { name: 'Sell' }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no feed, treat or sale dialog shows pen weight, withdrawal and welfare band beside the choice, and no deal block precedes confirmation',
    );
    await expect(office.getByText(/pen weight/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Swine screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the generic action receipt exists, but there is no Swine screen and no in-dialog receipt naming the pig action; 360 px and axe have only the Animals desk to run against',
    );
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test('A test names the behaviour: the ration names a missing component, and a withdrawal blocks every pork outlet with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no four-component swine ration marks a missing component and no pork outlet list carries a withdrawal with days remaining',
    );
    await expect(office.getByText(/missing component/i)).toBeVisible();
  });
});
