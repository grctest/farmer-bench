import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { createSession, openOffice, sessionDetail, stopSession, submitTurn } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower cooler - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Flower cooler` card under `Buildings &
 * works`; a `Store in cooler` verb on the flower harvest; a `Cold storage` chip
 * on flower lots; a `Cooler needed` gate on the florist sale dialog.
 *
 * Analysis (Partially supported): the engine owns a real cooler -
 * `build_structure` builds one for $4,000 with 2,400-bunch capacity and a fixed
 * 3.5 °C / 92.5% RH hold, `hold_flowers` enforces capacity and stamps the lot,
 * nightly energy/handling cost posts to the ledger, a failed cooler doubles
 * spoilage, and the Florist bench already shows holding temperature, sale
 * gates, cull tray and the flower budget; but there are no setpoints (the
 * engine has no setter), no grade forecast, no nightly decay line, no capacity
 * readout on the bench, and the bench's "cooler action" can match the dairy
 * bulk-tank cooler instead of the flower cooler.
 *
 * Results (prompt_results/entity-readiness/infrastructure/flower-cooler):
 * partially ready; overall Partially functional, economics Not verifiable;
 * findings 2 critical (FC-C1, FC-C2), 3 high (FC-H1, H-01, H-02), 0 medium,
 * 3 low (L-01, FC-L1, FC-L2).
 */
const prompt = loadPrompt('plan-prompt/infrastructure-09-flower-cooler.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build a cooler, store a flower lot and explain why the lot has the grade it does.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText('No flower enterprise activity.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no flower cooler exists to build, no flower lot can be stored in one, and no grade explanation is shown - the Florist bench is absent until a flower lot or crop exists',
    );
    await expect(office.getByText(/grade/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Capacity in bunches is enforced, and a full cooler refuses with a specific next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bench shows only bunches on hand from the enterprise budget, never held / 2,400 capacity - so a full cooler cannot refuse with a next step',
    );
    await expect(
      office.getByText(/bunch(es)? of capacity|capacity.*bunch/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Changing temperature or humidity visibly changes the grade forecast.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FC-L2 - holding values are structure fields with no writing tool and hold_flowers ignores caller setpoints, so no setpoint control or grade forecast can exist - the card must state the hold (3.5 °C / 92.5% RH) is fixed and repair is the only correction',
    );
    await expect(office.getByText(/grade forecast/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A failed cooler both blocks selling and speeds spoilage, and repair restores both.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FC-H1 - no cooler exists to fail, so neither the sale block nor the doubled spoilage appears, and the bench\'s cooler action can bind the dairy bulk-tank cooler instead; a failed asset at condition 85 does not accelerate spoilage because the decay path reads structure condition only',
    );
    await expect(office.getByText(/spoilage/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The sale price reflects the stored grade and is shown before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the flower panel shows revenue only; the grade ladder is on the Florist bench but the settlement price is marked not-published, so no sale dialog quotes a price by stored grade before selling',
    );
    await expect(office.getByText(/price.*grade|grade.*price/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Energy cost appears in the journal and the season summary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FC-L1 - nightly energy and handling post to the ledger, but the flower panel lists no $/day cooler cost and the season summary has no energy line; the charge is posted even for a failed or empty cooler',
    );
    await expect(office.getByText(/energy cost/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No path silently discards bunches or mints a cooler for free.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    // Stage 2: the build is priced once in cash and is unique; the second
    // build is refused rather than conjuring another cooler.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const built = await submitTurn(request, sessionId, [
        { name: 'build_structure', args: { structureKind: 'flower_cooler' } },
      ]);
      expect(built.ok, `the cooler should build: ${built.code}`).toBe(true);
      const cashAfter = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect((cashAfter ?? 0) - (cashBefore ?? 0)).toBe(-400_000);
      const again = await submitTurn(request, sessionId, [
        { name: 'build_structure', args: { structureKind: 'flower_cooler' } },
      ]);
      expect(again.ok, 'a second cooler is refused').toBe(false);
      expect(again.results[0]?.details?.['code']).toBe('DUPLICATE_STRUCTURE');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: FC-C1/FC-C2 - the build appends both a 500,000c structure and a 400,000c asset against 400,000c cash (a NAV mint), and selling the structure strands the linked asset, retains its NAV and crashes the next build',
    );
    await expect(office.getByText(/bunches accounted/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, JSON or lot id appears on the cooler surface; lots are chosen by variety, grade and nights held.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot picker by variety, grade and nights held exists; lots are identified by raw ids wherever they are listed',
    );
    await expect(
      office.getByRole('combobox', { name: /variety/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Temperature, humidity, capacity and decay are bounded, unit-labelled and defaulted to the last good setpoints, and a setpoint outside the safe band is explained before saving.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no setpoint form to bound or default - the holding spec (3.5 °C · 92.5% RH) is fixed at build and no safe band can be explained before saving',
    );
    await expect(office.getByText(/safe band/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The store step shows remaining capacity, current setpoints and the forecast beside the choice, and every store, repair and sale ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no store step, setpoint readout or forecast exists, and no store/repair/sale receipt is produced - the generic receipt shows money lines only',
    );
    await expect(office.getByText(/remaining capacity/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A cooler with no temperature reading shows `no reading` with the last known value, not a cold default; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Flower enterprise', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the flower surface publishes no temperature reading at all, so the no-reading state and its last known value are never shown - temperatures are reconstructed from held lots only',
    );
    await expect(office.getByText(/no reading/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('At 360 px the cooler card and sale dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    test.fail(
      true,
      'gap: no cooler card or sale dialog exists to measure, and target sizes are not checked - only the Money desk shell is',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Flower cooler' }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
