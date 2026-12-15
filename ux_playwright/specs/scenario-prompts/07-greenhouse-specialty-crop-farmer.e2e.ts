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
 * Greenhouse / protected high-value crop farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Greenhouse card on the farmstead map; a
 * Protected desk with Climate, Transplants, Scouting, Postharvest, Market and
 * Season tabs; suggestion cards; journal lines and inbox results; the daily
 * and nightly plan queue.
 */
const prompt = loadPrompt('scenario-prompts/07-greenhouse-specialty-crop-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Building a structure previews capital, frost buffer and nightly energy before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no protected-structure build preview with capital, frost buffer and nightly energy',
    );
    await expect(office.getByText(/frost buffer/i)).toBeVisible();
    await expect(office.getByText(/nightly energy/i)).toBeVisible();
  });

  test('Climate changes state what Night will do and post an itemized energy line afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no climate panel that says what Night will do, and no itemized greenhouse energy ledger line',
    );
    await expect(office.getByText(/what Night will do/i)).toBeVisible();
  });

  test('A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Nursery bench batch table with cells, expiry and establishment bonus is not on the Crops desk, and batches are not consumed exactly once',
    );
    await expect(office.getByText(/establishment bonus/i)).toBeVisible();
    await expect(office.getByText(/expiry|expires/i)).toBeVisible();
  });

  test('Sticky counts are presented as noisy estimates, never as hidden pest pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no sticky-card scouting panel showing a count band, trend and "estimate from sticky cards" note',
    );
    await expect(office.getByText(/sticky/i)).toBeVisible();
  });

  test('A beneficial release visibly changes pest or yield factors and is distinguishable from a spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no beneficial-release card distinct from a spray, and no visible pest or yield factor change',
    );
    await expect(office.getByText(/beneficial/i)).toBeVisible();
  });

  test('The line enforces daily capacity and shows trim loss and grade outturn for every graded lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no postharvest line card with daily capacity, trim loss and grade outturn',
    );
    await expect(office.getByText(/trim loss/i)).toBeVisible();
    await expect(office.getByText(/grade outturn/i)).toBeVisible();
  });

  test('Every sale channel shows its gates (certification, standing, delivery window) before a lot is chosen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: channel cards do not state certification, standing and delivery-window gates before a lot is chosen',
    );
    await expect(office.getByText(/delivery window/i)).toBeVisible();
  });

  test('Any margin projection the engine cannot settle shows "not enough settled data yet".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no margin projection is rendered with an honest "not enough settled data yet" state',
    );
    await expect(
      office.getByText(/not enough settled data yet/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Protected desk; houses, batches and lots are pickers labelled by crop, date and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Protected desk, and houses, batches and lots are not pickers labelled by crop, date and grade',
    );
    await expect(office.getByText(/protected/i).first()).toBeVisible();
  });

  test('Every number (acres, crates, kWh, $/crate, %RH, C) is bounded, unit-labelled and defaulted where safe; estimates (energy, grade range) are marked and a missing reading says "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no climate or pack readout carries bounded %RH, C, crates or kWh values with an estimate marker and "not published" for a missing sensor',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test('The climate, pack and contract dialogs show their deal - tonight\'s energy estimate, trim and grade outturn, receivable - before confirm, and end in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the climate, pack and contract dialogs have no deal preview and end in the generic action receipt',
    );
    await expect(office.getByText(/energy estimate/i)).toBeVisible();
    await expect(office.getByText(/receivable/i)).toBeVisible();
  });

  test('With the pack dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the pack dialog needs a harvest lot, and a fresh farm has none',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /pack/i })).toBeVisible();
  });

  test('A test names the Night consequence: enabling climate posts one itemized energy line and updates the settled humidity, and a batch cannot be planted twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no climate enable action, no itemized energy line and no settled humidity readout; a batch cannot be followed through two plant-outs',
    );
    await expect(office.getByText(/settled humidity/i)).toBeVisible();
  });
});
