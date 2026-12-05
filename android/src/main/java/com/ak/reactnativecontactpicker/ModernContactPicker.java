package com.ak.reactnativecontactpicker;

import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Email;
import android.provider.ContactsContract.CommonDataKinds.Phone;

import androidx.annotation.Nullable;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Android 17+ (API 37) privacy-preserving Contact Picker: Intent.ACTION_PICK_CONTACTS.
 *
 * Constants are read via reflection so the library compiles with any
 * compileSdk.
 *   Intent.ACTION_PICK_CONTACTS
 *   ContactsContract.Intents.EXTRA_PICK_CONTACTS_REQUESTED_DATA_FIELDS
 *   ContactsContract.Intents.EXTRA_PICK_CONTACTS_SELECTION_LIMIT
 *   ContactsContract.Intents.EXTRA_PICK_CONTACTS_MATCH_ALL_DATA_FIELDS
 */
final class ModernContactPicker {
  private static final int API_ANDROID_17 = 37;

  @Nullable private static final String ACTION;
  @Nullable private static final String EXTRA_REQUESTED_FIELDS;
  @Nullable private static final String EXTRA_SELECTION_LIMIT;
  @Nullable private static final String EXTRA_MATCH_ALL_FIELDS;

  static {
    String action = null, fields = null, limit = null, matchAll = null;
    if (Build.VERSION.SDK_INT >= API_ANDROID_17) {
      try {
        action = (String) Intent.class.getField("ACTION_PICK_CONTACTS").get(null);
        Class<?> intents = ContactsContract.Intents.class;
        fields = (String) intents.getField("EXTRA_PICK_CONTACTS_REQUESTED_DATA_FIELDS").get(null);
        limit = (String) intents.getField("EXTRA_PICK_CONTACTS_SELECTION_LIMIT").get(null);
        matchAll = (String) intents.getField("EXTRA_PICK_CONTACTS_MATCH_ALL_DATA_FIELDS").get(null);
      } catch (Throwable ignored) {
        action = null;
      }
    }
    ACTION = action;
    EXTRA_REQUESTED_FIELDS = fields;
    EXTRA_SELECTION_LIMIT = limit;
    EXTRA_MATCH_ALL_FIELDS = matchAll;
  }

  private ModernContactPicker() {}

  static boolean isAvailable() {
    return ACTION != null;
  }

  static Intent buildIntent(PickRequest req) {
    if (!isAvailable()) throw new IllegalStateException("Android 17 contact picker unavailable");

    ArrayList<String> mimeTypes = new ArrayList<>();
    if (req.wantsPhone) mimeTypes.add(Phone.CONTENT_ITEM_TYPE);
    if (req.wantsEmail) mimeTypes.add(Email.CONTENT_ITEM_TYPE);

    Intent intent = new Intent(ACTION);
    intent.putStringArrayListExtra(EXTRA_REQUESTED_FIELDS, mimeTypes);
    intent.putExtra(EXTRA_MATCH_ALL_FIELDS, req.requireAllFields);
    if (!req.multiple) {
      intent.putExtra(EXTRA_SELECTION_LIMIT, 1);
    } else if (req.limit > 0) {
      intent.putExtra(EXTRA_SELECTION_LIMIT, req.limit);
    }
    return intent;
  }

  static List<PickedContact> read(Context context, Uri sessionUri) {
    String[] projection = {
      ContactsContract.Contacts._ID,
      ContactsContract.Contacts.DISPLAY_NAME_PRIMARY,
      ContactsContract.Data.MIMETYPE,
      ContactsContract.Data.DATA1,
    };

    Map<String, PickedContact> byId = new LinkedHashMap<>();
    try (Cursor cursor = context.getContentResolver().query(sessionUri, projection, null, null, null)) {
      if (cursor == null) return PickedContact.empty();
      int idIdx = cursor.getColumnIndex(ContactsContract.Contacts._ID);
      int nameIdx = cursor.getColumnIndex(ContactsContract.Contacts.DISPLAY_NAME_PRIMARY);
      int mimeIdx = cursor.getColumnIndex(ContactsContract.Data.MIMETYPE);
      int dataIdx = cursor.getColumnIndex(ContactsContract.Data.DATA1);

      while (cursor.moveToNext()) {
        String id = idIdx >= 0 ? cursor.getString(idIdx) : null;
        if (id == null) continue;
        String name = nameIdx >= 0 ? cursor.getString(nameIdx) : null;

        PickedContact contact = byId.get(id);
        if (contact == null) {
          contact = new PickedContact(id, name);
          byId.put(id, contact);
        } else if (contact.name.isEmpty() && name != null) {
          contact.name = name;
        }

        String mime = mimeIdx >= 0 ? cursor.getString(mimeIdx) : null;
        String value = dataIdx >= 0 ? cursor.getString(dataIdx) : null;
        if (value == null || value.isEmpty()) continue;
        if (Phone.CONTENT_ITEM_TYPE.equals(mime)) contact.phones.add(value);
        else if (Email.CONTENT_ITEM_TYPE.equals(mime)) contact.emails.add(value);
      }
    }
    return new ArrayList<>(byId.values());
  }
}
