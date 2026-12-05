import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  getCapabilities,
  pickContact,
  pickContacts,
  PickContactsError,
  type ContactField,
  type PickedContact,
} from '@kapooraryan/react-native-contact-picker';
import { colors } from '../colors';

const capabilities = getCapabilities();

type Status = { kind: 'success' | 'cancelled' | 'error'; message: string };

export default function App() {
  const [wantPhone, setWantPhone] = useState(true);
  const [wantEmail, setWantEmail] = useState(false);
  const [requireAll, setRequireAll] = useState(false);
  const [contacts, setContacts] = useState<readonly PickedContact[]>([]);
  const [status, setStatus] = useState<Status>();

  const fields: ContactField[] = [];
  if (wantPhone) fields.push('phone');
  if (wantEmail) fields.push('email');

  async function run(pick: () => Promise<readonly PickedContact[]>) {
    setStatus(undefined);
    try {
      const result = await pick();
      setContacts(result);
      setStatus(
        result.length === 0
          ? { kind: 'cancelled', message: 'Cancelled' }
          : { kind: 'success', message: `Picked ${result.length}` }
      );
    } catch (error) {
      setStatus({
        kind: 'error',
        message:
          error instanceof PickContactsError
            ? `${error.code}: ${error.message}`
            : String(error),
      });
    }
  }

  const onPickOne = () =>
    run(async () => {
      const contact = await pickContact({
        fields,
        requireAllFields: requireAll,
      });
      return contact ? [contact] : [];
    });

  const onPickMany = () =>
    run(() =>
      pickContacts({ fields, maxContacts: 3, requireAllFields: requireAll })
    );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Contact picker</Text>
      <Text style={styles.caps}>
        {`${capabilities.provider} · multiple: ${capabilities.supportsMultipleSelection} · multipleFields: ${capabilities.supportsMultipleFields} · selectionLimit: ${capabilities.supportsSelectionLimit}`}
      </Text>

      <View style={styles.row}>
        <Button
          title="Phone"
          variant="toggle"
          selected={wantPhone}
          onPress={() => setWantPhone(!wantPhone)}
        />
        <Button
          title="Email"
          variant="toggle"
          selected={wantEmail}
          onPress={() => setWantEmail(!wantEmail)}
        />
        <Button
          title="Require all"
          variant="toggle"
          selected={requireAll}
          onPress={() => setRequireAll(!requireAll)}
        />
      </View>

      <Button
        title="Pick one contact"
        onPress={onPickOne}
        disabled={fields.length === 0 || !capabilities.isAvailable}
      />
      <Button
        title="Pick up to 3 contacts"
        onPress={onPickMany}
        disabled={
          fields.length === 0 || !capabilities.supportsMultipleSelection
        }
      />

      {status ? (
        <Text style={[styles.status, statusStyles[status.kind]]}>
          {status.message}
        </Text>
      ) : null}

      {contacts.map((contact, index) => (
        <View key={`${contact.id ?? 'web'}-${index}`} style={styles.card}>
          <Text style={styles.name}>{contact.name || '(no name)'}</Text>
          {contact.phones.map((phone) => (
            <Text key={phone} style={styles.detail}>
              {phone}
            </Text>
          ))}
          {contact.emails.map((email) => (
            <Text key={email} style={styles.detail}>
              {email}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function Button(props: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'toggle';
  selected?: boolean;
}) {
  const toggle = props.variant === 'toggle';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: props.disabled,
        selected: toggle ? props.selected : undefined,
      }}
      onPress={props.onPress}
      disabled={props.disabled}
      style={({ pressed }) => [
        styles.button,
        toggle ? styles.toggle : styles.primary,
        toggle && props.selected && styles.toggleSelected,
        !toggle && pressed && styles.primaryPressed,
        props.disabled && styles.buttonDisabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          toggle ? styles.toggleText : styles.primaryText,
          toggle && props.selected && styles.toggleTextSelected,
        ]}
      >
        {props.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.white },
  container: { padding: 24, paddingTop: 64, gap: 12 },
  title: { fontSize: 22, fontWeight: '600', color: colors.gray[900] },
  caps: { color: colors.gray[500], fontSize: 12 },
  row: { flexDirection: 'row', gap: 8 },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  primary: { backgroundColor: colors.blue[600], borderColor: colors.blue[600] },
  primaryPressed: {
    backgroundColor: colors.blue[700],
    borderColor: colors.blue[700],
  },
  toggle: {
    flex: 1,
    backgroundColor: colors.white,
    borderColor: colors.gray[300],
  },
  toggleSelected: {
    backgroundColor: colors.blue[50],
    borderColor: colors.blue[600],
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { fontWeight: '600' },
  primaryText: { color: colors.white },
  toggleText: { color: colors.gray[700] },
  toggleTextSelected: { color: colors.blue[700] },
  status: { padding: 12, borderRadius: 8 },
  card: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray[200],
    backgroundColor: colors.gray[50],
    gap: 2,
  },
  name: { fontWeight: '600', color: colors.gray[900] },
  detail: { color: colors.gray[600] },
});

const statusStyles = StyleSheet.create({
  success: { color: colors.green[700], backgroundColor: colors.green[50] },
  cancelled: { color: colors.amber[700], backgroundColor: colors.amber[50] },
  error: { color: colors.red[600], backgroundColor: colors.red[50] },
});
