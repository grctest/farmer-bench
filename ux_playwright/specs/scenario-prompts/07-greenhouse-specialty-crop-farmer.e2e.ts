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
 *
 * Analysis (Partially supported): the Field desk renders a Greenhouse houses
 * board and the Nursery card carries the engine's establishment estimate and
 * frost gate, while the Packhouse card covers line capacity, shelf clocks and
 * the grade ladder; but protected cultivation has no map card, no dedicated
 * desk, no climate "tonight" preview or energy estimate, the sticky count is a
 * bare integer, and trim loss appears nowhere.
 *
 * Results (prompt_results/agent-readiness-v6/greenhouse-specialty-crop-farmer):
 * partially functional; findings 0 critical, 1 high, 0 medium, 1 low - the
 * protected-cultivation stack is real, but GRH-01 has no enterprise margin or
 * capital-repayment view and GRH-06 silently waives Night energy and scouting
 * when cash is short; GRH-03/05 are resolved in current source.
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
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: build_protected_structure is a specialist tool with no catalog entry and no preview of capital, frost buffer or nightly energy - the greenhouse board does not even render without a house',
    );
    await expect(office.getByText(/frost buffer/i)).toBeVisible();
    await expect(office.getByText(/nightly energy/i)).toBeVisible();
  });

  test('Climate changes state what Night will do and post an itemized energy line afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: manage_greenhouse is specialist-only and nothing says what Night will do - no greenhouse energy figure is read anywhere in the dashboard, so there is no itemized energy line either; GRH-06 silently waives the Night energy and scouting when cash is short',
    );
    await expect(office.getByText(/what Night will do/i)).toBeVisible();
  });

  test('A transplant batch shows cells, expiry and the establishment bonus, and is consumed exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nursery', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Nursery card is the only batch surface - it shows plugs, health and a window, but no per-tray cell cap and no bonus at plant-out, and the plant form does not pick the batch from the tray list; GRH-05 resolved the engine transplant alerts that the desk does not render',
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
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sticky count is printed as an exact integer even though the engine projection is noise-scaled and capped - no band, trend or "estimate from sticky cards" note exists; GRH-03 resolved the disease-factor projection in manage_greenhouse status, but the desk still shows no band',
    );
    await expect(office.getByText(/sticky/i).first()).toBeVisible();
  });

  test('A beneficial release visibly changes pest or yield factors and is distinguishable from a spray.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Releases are counted in the desk header even before one is made.
    await expect(office.getByText(/Beneficial releases:/)).toBeVisible();
    test.fail(
      true,
      'gap: the release is its own catalog action but no card shows the resulting pest or yield factor change, and the label/re-entry facts are engine-side and never displayed before confirm',
    );
    await expect(office.getByText(/re-entry/i)).toBeVisible();
  });

  test('The line enforces daily capacity and shows trim loss and grade outturn for every graded lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: PackhouseCard covers capacity used, bottleneck and the grade ladder but no trim-loss or outturn readout exists, and the lot queue is not projected',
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
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: channel buttons appear only after a lot is chosen and the gate banner appears on the preview step - certification, standing and delivery window are not shown first',
    );
    await expect(office.getByText(/delivery window/i)).toBeVisible();
  });

  test('Any margin projection the engine cannot settle shows "not enough settled data yet".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no protected-enterprise margin card at all, so no honest unavailable state is rendered - the recap only shows farm-wide money rows; GRH-01 finds no enterprise budget or payback observation exists',
    );
    await expect(office.getByText(/not enough settled data yet/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Protected desk; houses, batches and lots are pickers labelled by crop, date and grade.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no Protected desk, and houses, batches and lots are not pickers labelled by crop, date and grade',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/protected/i).first()).toBeVisible();
  });

  test('Every number (acres, crates, kWh, $/crate, %RH, C) is bounded, unit-labelled and defaulted where safe; estimates (energy, grade range) are marked and a missing reading says "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no climate or pack readout carries bounded %RH, °C, crates or kWh values with an estimate marker, and a house with no humidity reading is not shown as "not published"',
    );
    await expect(office.getByText(/not published/i)).toBeVisible();
  });

  test("The climate, pack and contract dialogs show their deal - tonight's energy estimate, trim and grade outturn, receivable - before confirm, and end in an in-dialog receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Packhouse', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      "gap: there is no climate dialog and the pack and contract verbs are specialist forms - tonight's energy estimate, trim/grade outturn and the receivable never appear in a deal preview",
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
      'gap: the pack dialog needs a harvest lot, and a fresh farm has none - the guided pack verb is a specialist tool anyway',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /pack/i })).toBeVisible();
  });

  test('A test names the Night consequence: enabling climate posts one itemized energy line and updates the settled humidity, and a batch cannot be planted twice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Field desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no climate enable action, no itemized greenhouse energy line and no settled humidity readout; the plant form does not track a batch through two plant-outs',
    );
    await expect(office.getByText(/settled humidity/i)).toBeVisible();
  });
});
