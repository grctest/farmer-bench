import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Livestock feed and milking equipment - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Animals desk dairy page (herd, milk,
 * tank), the Equipment desk specialist tiles, the ration mixer (components and
 * policy), the milking routine card, the bulk tank card with temperature and
 * spoilage, the herd health and alert cards, the dairy bootstrap card, and the
 * milk check.
 *
 * Analysis (Partially supported): the Dairy desk is already a careful milk-room
 * board with the tank band, engine marks, SCC, mastitis, withdrawal, dump share
 * and an ordered sale gate, and the Animals desk adds milking counts and a
 * ration card, but there is no TMR mixer or ration policy view, no milk check
 * with grade and SCC discount, no tank litres against capacity, and no asset
 * tiles for the mixer, parlor and tank.
 *
 * Results (prompt_results/consequences/equipment/10-livestock-feed-and-milking-equipment):
 * overall Partially functional; the TMR, SCC, tank, outlet and settlement seams
 * are live; findings none high, none medium, 4 low (F1 dual tank-capacity
 * authority, F2 unbound TMR mixing, F3 display-only liner hours, F4 parlor
 * selection ignores the herd binding).
 */
const prompt = loadPrompt('consequences/equipment/10-livestock-feed-and-milking-equipment.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The dairy bootstrap path is disclosed with cost before it runs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    // The empty state names the two steps of the path, without a price.
    await expect(
      office.getByText(/No milking herd yet\. Buy dairy cattle in the Shop; bind a bulk tank before the first milking\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bootstrap is two unrelated actions with no card, cost or lead-time disclosure before it runs (report; gate 1 confirms dairyBootstrapPath is implemented and all three assets are purchasable, absent from the opening fleet)',
    );
    await expect(office.getByText(/bootstrap/i).first()).toBeVisible();
    await expect(office.getByText(/cost/i).first()).toBeVisible();
  });

  test('SCC and tank temperature are visible before they reach the processor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    // The header badges are always present and carry words.
    await expect(office.getByText(/Cooler down/).first()).toBeVisible();
    await expect(office.getByText(/Withdrawal/).first()).toBeVisible();
    test.fail(
      true,
      'gap: SCC and bulk-tank temperature render only inside a dairy herd row, and the opening farm has no dairy herd - the header shows counts, not SCC or °C (report; gate 6 proves WARM_TANK, COOLER_FAILURE and bulkTankObservation exist with the herd and enabling tool)',
    );
    await expect(office.getByText(/SCC/).first()).toBeVisible();
    await expect(office.getByText(/°C/).first()).toBeVisible();
  });

  test('A missed milking, a bad ration and a cooling lapse each show their herd-wide effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no milking, ration or cooling surface exists without a dairy herd, and nothing shows a herd-wide effect for each failure - the counts and the cause sit side by side with no linking sentence (report; gate 3 bounds missedMilkingFactor at -15% per session, capped at 3 misses, and gate 4 traces parlor/tank effects to the whole herd and the processor)',
    );
    await expect(office.getByText(/herd-wide/).first()).toBeVisible();
  });

  test('Unsafe milk is refused at every outlet and dumping posts the loss once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the market desk has no milk outlet gate and no dump action with a share input, so neither the every-outlet refusal nor the single loss line is shown (report; gate 8 proves milkOutletBlock runs for every outlet and gate 9 once-keys the full dump posting)',
    );
    await expect(office.getByText(/every outlet/i).first()).toBeVisible();
    await expect(office.getByText(/dump/i).first()).toBeVisible();
  });

  test('Feed, milk, repair and dump entries reconcile once in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown is bucket totals - no feed, milk, repair or dump lines settle once where the player can read them (report; gate 9 finds deterministic TMR lot ids, once-keyed dump notices and single milk-lot consumption)',
    );
    await expect(office.getByText(/milk/i).first()).toBeVisible();
  });

  test('No raw asset id (`tmr_mixer`, `milking_parlor`, `bulk_tank`), tool name or JSON appears on a player surface; the machine is named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    for (const rawId of ['tmr_mixer', 'milking_parlor', 'bulk_tank']) {
      await expect(
        office.getByText(rawId),
        `the raw asset id ${rawId} must not appear`,
      ).toHaveCount(0);
    }
    // Plain language: no JSON and no advertised tool name either.
    await plainLanguage(page);
    // The machine is named in words instead.
    await expect(office.getByText(/bulk tank/i).first()).toBeVisible();
  });

  test('Ration kg, milking count and dump share are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no ration, milking or dump controls exist on the dairy page, so nothing is bounded, unit-labelled or defaulted (report; F1: bulk-tank capacity has two authorities, BULK_TANK_CAPACITY_L = 2000 reported versus machine.milkCapacityL enforced)',
    );
    await expect(office.getByText(/dump share/i).first()).toBeVisible();
    await expect(office.getByText(/2,000 L/).first()).toBeVisible();
  });

  test('The ration and milking dialogs show the deal (intake, count, SCC direction, cost, cash before → after) before Confirm and end in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // There is a real actions card, even when no dairy tool is available.
    await expect(office.getByText('Dairy actions')).toBeVisible();
    await expect(
      office
        .getByText(/No dairy tools are available in this phase\./)
        .or(office.getByRole('button', { name: /milk|ration|feed/i }).first()),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no ration or milking dialog with a deal block, and no in-dialog receipt with "Do another" (report; F2: mix_tmr needs no bound tractor, operator or 75 hp power unit)',
    );
    await expect(office.getByText(/cash before/i).first()).toBeVisible();
  });

  test('The milking dialog is 360 px overflow-free and axe serious/critical clean, and SCC and tank temperature read without colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Dairy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Milk room'),
    ).toBeVisible();
    // The header badges already carry words beside their tone.
    await expect(office.getByText(/Cooler down/).first()).toBeVisible();
    // The desk as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no milking dialog to test, and no SCC or tank-temperature band renders without a herd',
    );
    await expect(office.getByText(/without colour/i).first()).toBeVisible();
  });
});
