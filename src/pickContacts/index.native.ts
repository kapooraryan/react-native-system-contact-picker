import type { PickedContact, PickOptions } from '../types';
import { getNativeModule, toPickContactsError } from '../internal/native';
import { normalizeOptions, toPickedContact } from '../internal/shared';

export async function pickContacts(
  options?: PickOptions
): Promise<PickedContact[]> {
  const nativeOptions = normalizeOptions(options);
  const nativeModule = getNativeModule();
  try {
    const contacts = await nativeModule.pickContacts(nativeOptions);
    const { limit } = nativeOptions;
    return (limit > 0 ? contacts.slice(0, limit) : contacts).map(
      toPickedContact
    );
  } catch (error) {
    throw toPickContactsError(error);
  }
}
