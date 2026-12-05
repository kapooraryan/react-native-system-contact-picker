# @kapooraryan/react-native-contact-picker

**@kapooraryan/react-native-contact-picker** lets users pick contacts with the system contact picker on Android, iOS and the web. Your app never asks for contacts permission: it only receives the contacts the user chooses.

## Features

- No permissions: no `READ_CONTACTS` on Android, no `NSContactsUsageDescription` on iOS
- Pick one contact or several
- Phone numbers, email addresses, or both
- Uses the Android 17 Contact Picker, with a fallback for older Android versions
- Uses [CNContactPickerViewController](https://developer.apple.com/documentation/contactsui/cncontactpickerviewcontroller) on iOS and the [Contact Picker API](https://developer.mozilla.org/en-US/docs/Web/API/Contact_Picker_API) on the web
- Works on the Old and New Architecture
- Written in TypeScript, works in JavaScript too

## Installation

```sh
npm i @kapooraryan/react-native-contact-picker
```

On iOS, install the pod:

```sh
cd ios && pod install
```

With Expo, use a [development build](https://docs.expo.dev/develop/development-builds/introduction/). The library doesn't work in Expo Go.

| Requirement | Version |
| --- | --- |
| React Native | 0.71+ (0.74+ with the New Architecture) |
| Android | 8.0 (API 26)+ |
| iOS | The minimum your React Native version supports |

### App setup

None on Android and iOS: you don't add permissions, intent filters, `<queries>` entries or `Info.plist` keys. The system picker grants your app access to only the contacts the user picks.

On the web, the page must be served over HTTPS, and `pickContacts` must be called from a user action such as a button press. Browsers refuse to open the picker otherwise.

## Usage

### Pick one contact

```ts
import { pickContact } from '@kapooraryan/react-native-contact-picker'

const contact = await pickContact()

if (contact) {
  console.log(contact.name, contact.phones)
}
```

`pickContact` returns `undefined` when the user cancels.

### Pick several contacts

```ts
import { pickContacts } from '@kapooraryan/react-native-contact-picker'

const contacts = await pickContacts({
  fields: ['phone', 'email'],
  maxContacts: 5,
})
```

`pickContacts` returns an empty array when the user cancels. It never returns more than `maxContacts` contacts.

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` | `('phone' \| 'email')[]` | `['phone']` | The data to return. Contacts without any of these can't be selected. |
| `maxContacts` | `number \| 'unlimited'` | `1` | The most contacts the user can pick. `pickContact` always uses `1`. |
| `requireAllFields` | `boolean` | `false` | Only allow contacts that have every field in `fields`. |

### Result

```ts
interface PickedContact {
  id?: string
  name: string
  phones: string[]
  emails: string[]
}
```

### Check what the device supports

`getCapabilities()` is synchronous, so you can use it while rendering:

```tsx
import { Button } from 'react-native'
import { getCapabilities, pickContacts } from '@kapooraryan/react-native-contact-picker'

export function InviteFriendsButton() {
  if (!getCapabilities().supportsMultipleSelection) return null

  return (
    <Button
      title="Invite friends"
      onPress={() => pickContacts({ maxContacts: 'unlimited' })}
    />
  )
}
```

| Field | Description |
| --- | --- |
| `isAvailable` | A contact picker exists on this device. |
| `provider` | `'android-contact-picker'`, `'android-legacy-pick'`, `'ios-contacts-ui'`, `'web-contact-picker'` or `'none'` |
| `supportsMultipleSelection` | The user can pick more than one contact. |
| `supportsMultipleFields` | Phone and email can be requested together. |
| `supportsSelectionLimit` | The picker itself stops the user at `maxContacts`. |

### Errors

Errors are thrown as `PickContactsError`, with a `code`:

```ts
import { pickContacts, PickContactsError } from '@kapooraryan/react-native-contact-picker'

try {
  const contacts = await pickContacts()
} catch (error) {
  if (error instanceof PickContactsError && error.code === 'busy') {
    // A picker is already open
  }
}
```

| Code | Meaning |
| --- | --- |
| `busy` | A picker is already open. |
| `no-foreground-screen` | The app has no visible screen to show the picker from. |
| `picker-unavailable` | No app on the device can show a contact picker. |
| `read-failed` | The picked contacts could not be read. |
| `unsupported` | This platform has no contact picker. |

Invalid options, such as `maxContacts: 0`, throw a `TypeError`.

## Platform behavior

| | Android 17+ | Android 8–16 | iOS | Web |
| --- | --- | --- | --- | --- |
| Pick several contacts | Yes | No, one at a time | Yes | Yes |
| Phone and email together | Yes | No, phone is used | Yes | Yes |
| Picker stops the user at `maxContacts` | Yes | Not needed | No | No |
| Values returned | Every requested value | Only the tapped number or email | Every requested value | Every requested value |

On iOS and the web, the picker has no setting for a limit, so the user can select more than `maxContacts`. The extra contacts are dropped before the result is returned, and which ones are dropped isn't guaranteed.

On Android 17, the system picker allows at most 100 contacts per pick, so `'unlimited'` and larger `maxContacts` values are capped at 100.

## Limitations

- Only names, phone numbers and email addresses are returned. Photos, addresses and other details are not.
- On the web, only browsers with the Contact Picker API are supported (currently Chrome on Android). Elsewhere, `getCapabilities().isAvailable` is `false`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

[Aryan Kapoor](https://github.com/kapooraryan)

## License

MIT
