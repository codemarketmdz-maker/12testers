package com.codemarket.testers;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.os.Build;
import java.util.HashSet;
import java.util.Set;

/** Notificación de un mensaje, una sola vez por aviso. */
final class Avisos {
  static synchronized void mostrar(Context c, String id, String titulo, String texto) {
    SharedPreferences s = c.getSharedPreferences("t", 0);
    Set<String> vistos = new HashSet<String>(s.getStringSet("vistos", new HashSet<String>()));
    if (!vistos.add(id)) return;
    if (vistos.size() > 500) { vistos.clear(); vistos.add(id); }
    s.edit().putStringSet("vistos", vistos).apply();
    NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    Notification.Builder b;
    if (Build.VERSION.SDK_INT >= 26) {
      n.createNotificationChannel(new NotificationChannel("chat", "Mensajes", NotificationManager.IMPORTANCE_HIGH));
      b = new Notification.Builder(c, "chat");
    } else b = new Notification.Builder(c).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
    PendingIntent pi = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    n.notify(id.hashCode(), b.setSmallIcon(R.drawable.aviso).setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.drawable.icono_app))
        .setContentTitle(titulo).setContentText(texto).setStyle(new Notification.BigTextStyle().bigText(texto))
        .setContentIntent(pi).setAutoCancel(true).build());
  }
}
