package com.codemarket.testers;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.google.android.gms.ads.*;
import com.google.android.ump.*;

/** Banner de AdMob arriba de la pantalla (lejos de los botones), solo en la versión de Play. */
final class Anuncios {
  private static final String BLOQUE = "ca-app-pub-4473961405823313/4196050129";
  private static final String PRUEBA = "ca-app-pub-3940256099942544/6300978111";

  static void poner(final Activity a, FrameLayout marco) {
    // Si Play tiene una versión nueva, muestra su pantalla de actualización.
    final com.google.android.play.core.appupdate.AppUpdateManager m =
        com.google.android.play.core.appupdate.AppUpdateManagerFactory.create(a);
    m.getAppUpdateInfo().addOnSuccessListener(i -> {
      if (i.updateAvailability() == 2 && i.isUpdateTypeAllowed(1))
        try {
          m.startUpdateFlowForResult(i, a, com.google.android.play.core.appupdate.AppUpdateOptions.newBuilder(1).build(), 9);
        } catch (Exception e) { }
    });
    View web = marco.getChildAt(0);
    marco.removeView(web);
    final LinearLayout columna = new LinearLayout(a);
    columna.setOrientation(LinearLayout.VERTICAL);
    columna.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
    marco.addView(columna);
    final ConsentInformation c = UserMessagingPlatform.getConsentInformation(a);
    final boolean[] puesto = {false};
    final Runnable mostrar = new Runnable() { public void run() {
      if (puesto[0] || !c.canRequestAds() || a.isDestroyed()) return;
      puesto[0] = true;
      MobileAds.initialize(a);
      AdView banner = new AdView(a);
      boolean depurando = (a.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
      banner.setAdUnitId(depurando ? PRUEBA : BLOQUE);
      banner.setAdSize(AdSize.BANNER);
      LinearLayout fila = new LinearLayout(a);
      fila.setGravity(android.view.Gravity.CENTER);
      fila.addView(banner);
      columna.addView(fila, 0, new LinearLayout.LayoutParams(-1, -2));
      banner.loadAd(new AdRequest.Builder().build());
      // Acceso para cambiar el consentimiento, solo donde la ley lo exige.
      if (c.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
        TextView t = new TextView(a);
        t.setText("Privacidad de anuncios / Ad privacy");
        t.setTextColor(0xFF8A8F99);
        t.setPadding(24, 8, 24, 8);
        t.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
          UserMessagingPlatform.showPrivacyOptionsForm(a, e -> { });
        }});
        columna.addView(t, 1);
      }
    }};
    c.requestConsentInfoUpdate(a, new ConsentRequestParameters.Builder().build(),
        () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(a, e -> mostrar.run()),
        e -> mostrar.run());
    mostrar.run();
  }
}
