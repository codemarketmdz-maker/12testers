package com.codemarket.testers;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.os.Process;

/** Cuánto se usó hoy (hora argentina) una app en prueba. Necesita "Acceso a datos de uso". */
final class Uso {
  static boolean permitido(Context c) {
    AppOpsManager a = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
    return a.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED;
  }

  static long dia() { return (System.currentTimeMillis() - 10800000L) / 86400000L; }

  static int segundos(Context c, String paquete) {
    if (!permitido(c)) return 0;
    long ahora = System.currentTimeMillis(), desde = dia() * 86400000L + 10800000L, abierta = 0, total = 0;
    UsageEvents eventos = ((UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE)).queryEvents(desde, ahora);
    UsageEvents.Event e = new UsageEvents.Event();
    while (eventos.hasNextEvent()) {
      eventos.getNextEvent(e);
      if (!paquete.equals(e.getPackageName())) continue;
      if (e.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) abierta = e.getTimeStamp();
      else if (e.getEventType() == UsageEvents.Event.MOVE_TO_BACKGROUND && abierta > 0) { total += e.getTimeStamp() - abierta; abierta = 0; }
    }
    if (abierta > 0) total += ahora - abierta;
    return (int) (total / 1000);
  }
}
