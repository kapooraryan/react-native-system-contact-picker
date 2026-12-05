import { pickContacts } from '../pickContacts';
import type { PickedContact, PickOptions } from '../types';

export async function pickContact(
  options?: Omit<PickOptions, 'maxContacts'>
): Promise<PickedContact | undefined> {
  const [first] = await pickContacts({ ...options, maxContacts: 1 });
  return first;
}
