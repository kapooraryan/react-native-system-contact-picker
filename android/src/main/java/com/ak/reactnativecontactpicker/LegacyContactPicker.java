package com.ak.reactnativecontactpicker;

import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Email;
import android.provider.ContactsContract.CommonDataKinds.Phone;

import java.util.ArrayList;
import java.util.List;

final class LegacyContactPicker {
  private LegacyContactPicker() {}

  static Intent buildIntent(PickRequest req) {
    Intent intent = new Intent(Intent.ACTION_PICK);
    intent.setType(req.wantsPhone ? Phone.CONTENT_TYPE : Email.CONTENT_TYPE);
    return intent;
  }

  static List<PickedContact> read(Context context, Uri dataUri, PickRequest req) {
    String[] projection = {
      ContactsContract.Data.CONTACT_ID,
      ContactsContract.Contacts.DISPLAY_NAME,
      ContactsContract.Data.DATA1, // Phone.NUMBER / Email.ADDRESS
    };

    List<PickedContact> out = new ArrayList<>();
    try (Cursor cursor = context.getContentResolver().query(dataUri, projection, null, null, null)) {
      if (cursor == null || !cursor.moveToFirst()) return out;
      String id = cursor.getString(0);
      PickedContact contact = new PickedContact(id == null ? "" : id, cursor.getString(1));
      String value = cursor.getString(2);
      if (value != null && !value.isEmpty()) {
        if (req.wantsPhone) contact.phones.add(value);
        else contact.emails.add(value);
      }
      out.add(contact);
    }
    return out;
  }
}
