export type WebContactProperty = 'name' | 'email' | 'tel';

export interface WebContact {
  name?: string[];
  email?: string[];
  tel?: string[];
}

export interface WebContactsManager {
  select(
    properties: WebContactProperty[],
    options?: { multiple?: boolean }
  ): Promise<WebContact[]>;
}

interface NavigatorWithContacts extends Navigator {
  contacts?: Partial<WebContactsManager>;
}

interface GlobalWithNavigator {
  navigator?: NavigatorWithContacts;
}

export function getWebContactsManager(): WebContactsManager | undefined {
  const scope: GlobalWithNavigator = globalThis;
  const contacts = scope.navigator?.contacts;
  const select = contacts?.select;
  if (contacts === undefined || select === undefined) return undefined;
  return { select: select.bind(contacts) };
}
