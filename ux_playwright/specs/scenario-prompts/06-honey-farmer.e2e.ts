import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Honey farmer (apiary only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Apiary card on the farmstead map; an
 * Apiary screen with Hives, Colonies, Bloom, Contracts, Honey, Sell and History
 * tabs; a hive card with strength and mite chips; suggestion cards, journal
 * lines, inbox results and the daily chore list.
 */
const prompt = loadPrompt('scenario-prompts/06-honey-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Planning an extraction is visibly distinct from the Evening harvest that mints a lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Honey tab does not separate an extraction plan ("no lot created") from the Evening harvest that mints a lot',
    );
    await expect(office.getByText(/no lot created/i)).toBeVisible();
    await expect(office.getByText(/harvest in the evening/i)).toBeVisible();
  });

  test('A treatment shows its honey withdrawal before it is applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the treat flow shows no honey-withdrawal days or supers affected before the treatment is applied',
    );
    await expect(office.getByText(/withdrawal/i)).toBeVisible();
  });

  test('A contract offer shows field, bloom window, hives required and the booking-fee fallback before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Contracts tab shows no offer card with field, bloom window, required hives and a booking-fee fallback',
    );
    await expect(office.getByText(/bloom window/i)).toBeVisible();
    await expect(office.getByText(/booking fee/i)).toBeVisible();
  });

  test('Honey oversupply, carryover and buyer standing are visible before a lot is sold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Sell tab shows no oversupply, carryover or buyer-standing read before a lot is sold',
    );
    await expect(office.getByText(/oversupply/i)).toBeVisible();
    await expect(office.getByText(/carryover/i)).toBeVisible();
  });

  test('A colony loss states its cause and the stores left.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no colony-loss card names the cause and the stores left',
    );
    await expect(office.getByText(/colony loss|winter loss/i)).toBeVisible();
  });

  test('Storage capacity is checked before harvest, not after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the harvest preview does not check honey-house storage capacity before minting a lot',
    );
    await expect(office.getByText(/storage capacity|capacity left/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the apiary surface; hives, lots and buyers are pickers labelled by strength, grade and channel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: hive, lot and buyer choices are not pickers labelled by strength, grade and channel',
    );
    await expect(office.getByText(/strength/i).first()).toBeVisible();
  });

  test('Every number (mites per 100 bees, kg honey, withdrawal days, hives, fee) is bounded, unit-labelled and defaulted where safe; a missing mite count says "not inspected", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the hive cards render no mite count at all, so a never-inspected hive cannot say "not inspected" instead of 0',
    );
    await expect(office.getByText(/not inspected/i)).toBeVisible();
  });

  test('The treat, harvest and contract dialogs show the deal - cost, withdrawal, lot or fee, cash after - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the treat, harvest and contract dialogs end in the generic action receipt without the deal lines (withdrawal, lot or fee, cash after)',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('With the treat dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the treat dialog needs a colony on the farm, and a fresh farm has none',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /treat/i })).toBeVisible();
  });

  test('A test names the extraction-versus-harvest distinction: planning an extraction creates no lot, and only the Evening harvest mints one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no extraction plan action that states "no lot created", and no separate Evening harvest action that mints a lot',
    );
    await expect(office.getByText(/plan extraction/i)).toBeVisible();
    await expect(office.getByText(/mint/i)).toBeVisible();
  });
});
