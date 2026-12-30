package com.codemarket.testers;

import android.app.Activity;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.widget.Button;
import android.widget.LinearLayout;
import android.app.NotificationManager;
import android.content.DialogInterface;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.os.CancellationSignal;
import android.view.Gravity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.widget.Toast;

public class MainActivity extends Activity {
  static final String BASE = "https://app.local/";
  private WebView w;
  private ValueCallback<Uri[]> archivo;
  private FrameLayout marco;
  private View candado;
  private long salida;
  private boolean pidiendo;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    w = new WebView(this);
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    w.setWebChromeClient(new WebChromeClient() {
      // Permite elegir la imagen del ícono.
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (archivo != null) archivo.onReceiveValue(null);
        archivo = cb;
        try {
          Intent i = new Intent(Intent.ACTION_GET_CONTENT);
          i.addCategory(Intent.CATEGORY_OPENABLE);
          i.setType("image/*");
          startActivityForResult(i, 2);
        } catch (Exception e) { archivo = null; return false; }
        return true;
      }
    });
    w.setWebViewClient(new WebViewClient() {
      // Los archivos de la app se sirven desde una dirección https local (Firebase lo necesita).
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        String u = r.getUrl().toString();
        if (!u.startsWith(BASE)) return null;
        String p = r.getUrl().getPath().substring(1);
        String tipo = p.endsWith(".js") ? "application/javascript" : "text/html";
        try { return new WebResourceResponse(tipo, "utf-8", getAssets().open(p)); }
        catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", null); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (r.getUrl().toString().startsWith(BASE)) return false;
        ver(r.getUrl().toString());
        return true;
      }
    });
    w.addJavascriptInterface(new Puente(), "Android");
    // Android 15 en adelante dibuja la app debajo de las barras: se deja el margen a mano.
    marco = new FrameLayout(this);
    marco.setBackgroundColor(0xFF0B1F4D);
    marco.addView(w);
    if (Build.VERSION.SDK_INT >= 35)
      marco.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
        @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
          Insets m = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
          v.setPadding(m.left, m.top, m.right, m.bottom);
          return WindowInsets.CONSUMED;
        }
      });
    setContentView(marco);
    if (Build.VERSION.SDK_INT >= 35)
      getWindow().getInsetsController().setSystemBarsAppearance(0,
          WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
    w.loadUrl(BASE + "index.html");
    if (conHuella()) trabar();
    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
      requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
    JobScheduler js = (JobScheduler) getSystemService(Context.JOB_SCHEDULER_SERVICE);
    JobInfo anterior = js.getPendingJob(1);
    if (anterior == null || anterior.getIntervalMillis() != 15 * 60 * 1000L)
      js.schedule(new JobInfo.Builder(1, new ComponentName(this, Revisor.class))
          .setPeriodic(15 * 60 * 1000L)
          .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
          .setPersisted(true).build());
  }

  @Override protected void onActivityResult(int pedido, int resultado, Intent datos) {
    super.onActivityResult(pedido, resultado, datos);
    if (pedido == 2 && archivo != null) {
      archivo.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, datos));
      archivo = null;
    }
  }

  /** El botón atrás vuelve dentro de la app; recién desde el inicio se sale. */
  @Override public void onBackPressed() {
    if (candado != null) { moveTaskToBack(true); return; }
    w.evaluateJavascript("!!(window.atras && atras())", new ValueCallback<String>() {
      @Override public void onReceiveValue(String resuelto) {
        if ("true".equals(resuelto)) return;
        if (w.canGoBack()) w.goBack(); else moveTaskToBack(true);
      }
    });
  }

  @Override protected void onStop() {
    super.onStop();
    if (candado == null) salida = System.currentTimeMillis();
    // Una revisión al minuto de salir, además de las periódicas.
    ((JobScheduler) getSystemService(Context.JOB_SCHEDULER_SERVICE)).schedule(
        new JobInfo.Builder(2, new ComponentName(this, Revisor.class))
            .setMinimumLatency(60000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
  }

  private boolean huellaPosible() {
    if (Build.VERSION.SDK_INT < 28) return false;
    if (Build.VERSION.SDK_INT >= 29) {
      BiometricManager m = getSystemService(BiometricManager.class);
      return m != null && m.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
    }
    FingerprintManager f = getSystemService(FingerprintManager.class);
    return f != null && f.isHardwareDetected() && f.hasEnrolledFingerprints();
  }

  private boolean conHuella() { return getSharedPreferences("t", 0).getBoolean("huella", false) && huellaPosible(); }

  private void trabar() {
    if (candado == null) {
      LinearLayout l = new LinearLayout(this);
      l.setOrientation(LinearLayout.VERTICAL);
      l.setGravity(Gravity.CENTER);
      l.setBackgroundColor(0xFF0B1F4D);
      l.setClickable(true);
      Button huella = new Button(this);
      huella.setText("Desbloquear con huella");
      huella.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { pedirHuella(); } });
      Button clave = new Button(this);
      clave.setText("Entrar con contraseña");
      clave.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
        getSharedPreferences("t", 0).edit().putBoolean("huella", false).apply();
        w.evaluateJavascript("window.salirSesion && salirSesion()", null);
        destrabar();
      }});
      l.addView(huella);
      l.addView(clave);
      candado = l;
      marco.addView(candado);
    }
    pedirHuella();
  }

  private void destrabar() {
    if (candado != null) marco.removeView(candado);
    candado = null;
    salida = System.currentTimeMillis();
  }

  private void pedirHuella() {
    if (pidiendo || Build.VERSION.SDK_INT < 28) return;
    pidiendo = true;
    BiometricPrompt.Builder b = new BiometricPrompt.Builder(this).setTitle("12Testers");
    if (Build.VERSION.SDK_INT >= 29) b.setDeviceCredentialAllowed(true);
    else b.setNegativeButton("Cancelar", getMainExecutor(), new DialogInterface.OnClickListener() {
      public void onClick(DialogInterface d, int c) { pidiendo = false; }
    });
    b.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
      @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { pidiendo = false; destrabar(); }
      @Override public void onAuthenticationError(int codigo, CharSequence m) { pidiendo = false; }
    });
  }

  @Override protected void onResume() {
    super.onResume();
    if (candado == null && salida > 0 && conHuella() && System.currentTimeMillis() - salida > 60000) trabar();
    if (w != null) w.evaluateJavascript("window.alVolver && alVolver()", null);
  }

  private boolean ver(String url) {
    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); return true; }
    catch (Exception e) { Toast.makeText(this, "No se pudo abrir", Toast.LENGTH_SHORT).show(); return false; }
  }

  class Puente {
    @JavascriptInterface public String repo() { return getString(R.string.repo); }
    @JavascriptInterface public int version() {
      try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return Integer.MAX_VALUE; }
    }
    @JavascriptInterface public void compartir(final String texto) {
      runOnUiThread(new Runnable() { public void run() {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto);
        startActivity(Intent.createChooser(i, "Compartir la app"));
      }});
    }
    @JavascriptInterface public boolean instalada(String paquete) {
      return getPackageManager().getLaunchIntentForPackage(paquete) != null;
    }
    @JavascriptInterface public boolean abrirApp(String paquete) {
      Intent i = getPackageManager().getLaunchIntentForPackage(paquete);
      if (i == null) return false;
      try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return true; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public boolean permisoUso() { return Uso.permitido(MainActivity.this); }
    @JavascriptInterface public void pedirPermisoUso() {
      try { startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)); } catch (Exception e) { }
    }
    @JavascriptInterface public int segundos(String paquete) { return Uso.segundos(MainActivity.this, paquete); }
    @JavascriptInterface public void pruebas(String lista) { getSharedPreferences("t", 0).edit().putString("pruebas", lista).apply(); }
    @JavascriptInterface public void notificar(String id, String titulo, String texto) { Avisos.mostrar(MainActivity.this, id, titulo, texto); }
    @JavascriptInterface public boolean notificacionesActivas() {
      return ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
    }
    @JavascriptInterface public void ajustesNotificaciones() {
      try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { }
    }
    @JavascriptInterface public boolean huellaDisponible() { return huellaPosible(); }
    @JavascriptInterface public boolean huellaActiva() { return conHuella(); }
    @JavascriptInterface public void huella(boolean si) { getSharedPreferences("t", 0).edit().putBoolean("huella", si).apply(); }
    @JavascriptInterface public void abrirEnlace(final String url) {
      if (url.startsWith("https://") || url.startsWith("market://")) runOnUiThread(new Runnable() { public void run() { ver(url); } });
    }
    @JavascriptInterface public void copiar(final String texto) {
      runOnUiThread(new Runnable() { public void run() {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("testers", texto));
        Toast.makeText(MainActivity.this, "Copiado", Toast.LENGTH_SHORT).show();
      }});
    }
    /** Sesión con la que el revisor lee los avisos propios con la app cerrada. Vacía al cerrar sesión. */
    @JavascriptInterface public void sesion(String proyecto, String clave, String uid, String renovacion) {
      getSharedPreferences("t", 0).edit().putString("proyecto", proyecto).putString("clave", clave)
          .putString("uid", uid).putString("renovacion", renovacion).apply();
    }
    @JavascriptInterface public void ajustesBateria() {
      runOnUiThread(new Runnable() { public void run() {
        // En Huawei/Honor lo que manda es "Inicio de aplicaciones"; en el resto, la ficha de 12Testers → Batería.
        try {
          startActivity(new Intent().setComponent(new ComponentName("com.huawei.systemmanager",
              "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")));
          return;
        } catch (Exception e) { }
        try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
        catch (Exception e) { Toast.makeText(MainActivity.this, "Abrí Ajustes → Batería", Toast.LENGTH_LONG).show(); }
      }});
    }
    /** Datos que usa el revisor en segundo plano: apps reservadas que esperan aprobación y cuántas apps hay que abrir. */
    @JavascriptInterface public void vigilar(String proyecto, String clave, String esperando, int activas) {
      getSharedPreferences("t", 0).edit().putString("proyecto", proyecto).putString("clave", clave)
          .putString("esperando", esperando).putInt("activas", activas).apply();
    }
  }
}
