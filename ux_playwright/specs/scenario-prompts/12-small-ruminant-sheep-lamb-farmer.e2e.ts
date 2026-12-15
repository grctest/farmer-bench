import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Sheep / small-ruminant farmer (wool and lamb) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Sheep card on the farmstead map; a Flock
 * screen with Home, Feed, Health, Wool, Pasture, Predation, Sell and History
 * tabs; suggestion cards ("Shearing is due in 6 days - book the shed");
 * journal lines, inbox results and the chore list.
 */
const prompt = loadPrompt('scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Shearing shows the annual gate and creates one wool lot with a grade.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Wool tab with an annual shearing gate or a wool lot carrying a grade',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/annual clip gate|already shorn/i)).toBeVisible();
  });

  test('A drench shows the FEC evidence, the withdrawal and the resistance cost.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Animals desk shows a withdrawal clock and a drench-resistance note, but no FEC egg count as evidence and no resistance cost in the drench dialog',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no egg count recorded/i)).toBeVisible();
  });

  test('Pasture shows rest days, residual height and stocking density before grazing.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no pasture panel shows rest days, residual height and stocking density together before a mob is moved.',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/residual height/i)).toBeVisible();
  });

  test('A predator control shows permits, decay and the paddock it protects.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no predation panel with a control\'s permits, decay and the paddock it protects',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/permits/i)).toBeVisible();
  });

  test('A guardian dog is assigned to a specific mob and that assignment is visible.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no guardian-dog card names the mob a dog is assigned to',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/dog assigned to/i)).toBeVisible();
  });

  test('A copper-bearing mineral is flagged as unsafe for sheep before it is fed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: copper is shown as a band with a toxic threshold, but nothing flags a copper-bearing mineral as unsafe for sheep before feeding',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/toxic to sheep/i)).toBeVisible();
  });

  test('Every sale outlet applies the same withdrawal, standstill and movement gate.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale gate is described per action field but no single gate lists withdrawal, standstill and movement for every outlet alike',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/same gate/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot/animal id appears on a player surface; mob, paddock and dog pickers show human names with head counts.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: animal records are listed by raw id, and mob, paddock and dog pickers do not show human names with head counts',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/96 ewes/)).toBeVisible();
  });

  test('Every quantity (head, mL, cm, days) is bounded, unit-labelled and defaulted from the suggested mob, product or paddock; an absent FEC or heat-relief reading is shown as "not measured", never zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: quantities are not bounded with a unit chip and a suggested default, and an absent FEC or heat-relief reading is not shown as "not measured"',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/heat relief/i)).toBeVisible();
  });

  test('The drench and sale dialogs show current state (resistance meter, withdrawal days, gate) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the drench and sale dialogs do not put a resistance meter, withdrawal days and the gate beside the choice with the full deal before commitment',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/resistance meter/i)).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt, and the Flock screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Flock screen with its own tabs and in-dialog receipts, so its 360 px layout and axe state cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Flock screen/i)).toBeVisible();
  });

  test('A test names the behaviour: the annual shearing gate refusing a second clip, and the drench dialog showing FEC evidence, withdrawal and resistance cost.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: neither the annual shearing gate nor a drench dialog with FEC evidence, withdrawal and resistance cost exists',
    );
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/second clip/i)).toBeVisible();
  });
});
