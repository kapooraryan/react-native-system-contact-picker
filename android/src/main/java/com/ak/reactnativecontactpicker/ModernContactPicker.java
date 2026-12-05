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
 * Android 17+ (API 37) privacy-preserving Contact Picker.
 *
 * Constants are read via reflection so the library compiles with any
 * compileSdk. All live in android.provider.ContactsPickerSessionContract:
 *   ACTION_PICK_CONTACTS
 *   EXTRA_PICK_CONTACTS_REQUESTED_DATA_FIELDS
 *   EXTRA_PICK_CONTACTS_SELECTION_LIMIT
 *   EXTRA_PICK_CONTACTS_MATCH_ALL_DATA_FIELDS
 * plus Intent.EXTRA_USE_SYSTEM_CONTACTS_PICKER, which apps targeting SDK < 37
 * must set or the system picker forwards the request to the contacts app.
 */
final class ModernContactPicker {
  private static final int API_ANDROID_17 = 37;
  private static final int MAX_SELECTION_LIMIT = 100;

  @Nullable private static final String ACTION;
  @Nullable private static final String EXTRA_REQUESTED_FIELDS;
  @Nullable private static final String EXTRA_SELECTION_LIMIT;
  @Nullable private static final String EXTRA_MATCH_ALL_FIELDS;
  @Nullable private static final String EXTRA_USE_SYSTEM_PICKER;

  static {
    String action = null, fields = null, limit = null, matchAll = null, useSystem = null;
    if (Build.VERSION.SDK_INT >= API_ANDROID_17) {
      try {
        Class<?> contract = Class.forName("android.provider.ContactsPickerSessionContract");
        action = (String) contract.getField("ACTION_PICK_CONTACTS").get(null);
        fields = (String) contract.getField("EXTRA_PICK_CONTACTS_REQUESTED_DATA_FIELDS").get(null);
        limit = (String) contract.getField("EXTRA_PICK_CONTACTS_SELECTION_LIMIT").get(null);
        matchAll = (String) contract.getField("EXTRA_PICK_CONTACTS_MATCH_ALL_DATA_FIELDS").get(null);
        useSystem = (String) Intent.class.getField("EXTRA_USE_SYSTEM_CONTACTS_PICKER").get(null);
      } catch (Throwable ignored) {
        action = null;
      }
    }
    ACTION = action;
    EXTRA_REQUESTED_FIELDS = fields;
    EXTRA_SELECTION_LIMIT = limit;
    EXTRA_MATCH_ALL_FIELDS = matchAll;
    EXTRA_USE_SYSTEM_PICKER = useSystem;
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
    intent.putExtra(EXTRA_USE_SYSTEM_PICKER, true);
    intent.putStringArrayListExtra(EXTRA_REQUESTED_FIELDS, mimeTypes);
    intent.putExtra(EXTRA_MATCH_ALL_FIELDS, req.requireAllFields);
    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, req.multiple);
    if (req.multiple) {
      int limit = req.limit > 0 ? Math.min(req.limit, MAX_SELECTION_LIMIT) : MAX_SELECTION_LIMIT;
      intent.putExtra(EXTRA_SELECTION_LIMIT, limit);
    }
    return intent;
  }

  static List<PickedContact> read(Context context, Uri sessionUri) {
    String[] projection = {
      ContactsContract.Data.CONTACT_ID,
      ContactsContract.Contacts.DISPLAY_NAME_PRIMARY,
      ContactsContract.Data.MIMETYPE,
      ContactsContract.Data.DATA1,
    };

    Map<String, PickedContact> byId = new LinkedHashMap<>();
    try (Cursor cursor = context.getContentResolver().query(sessionUri, projection, null, null, null)) {
      if (cursor == null) return PickedContact.empty();
      int idIdx = cursor.getColumnIndex(ContactsContract.Data.CONTACT_ID);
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
