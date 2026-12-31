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
import android.app.NotificationManager;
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
        String tipo = p.endsWith(".js") ? "application/javascript" : p.endsWith(".png") ? "image/png" : "text/html";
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
    boolean oscuro = Build.VERSION.SDK_INT >= 29 && (getResources().getConfiguration().uiMode & 48) == 32;
    int fondo = oscuro ? 0xFF000000 : 0xFFFFFFFF;
    marco.setBackgroundColor(fondo);
    w.setBackgroundColor(fondo);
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
    Anuncios.poner(this, marco);
    // Barras del sistema del mismo color que la app, con íconos que contrasten.
    if (Build.VERSION.SDK_INT >= 26) {
      getWindow().setStatusBarColor(fondo);
      getWindow().setNavigationBarColor(fondo);
      int claras = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      View barra = getWindow().getDecorView();
      barra.setSystemUiVisibility(oscuro ? barra.getSystemUiVisibility() & ~claras : barra.getSystemUiVisibility() | claras);
    }
    w.loadUrl(BASE + "index.html");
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
    w.evaluateJavascript("!!(window.atras && atras())", new ValueCallback<String>() {
      @Override public void onReceiveValue(String resuelto) {
        if ("true".equals(resuelto)) return;
        if (w.canGoBack()) w.goBack(); else moveTaskToBack(true);
      }
    });
  }

  @Override protected void onStop() {
    super.onStop();
    // Una revisión al minuto de salir, además de las periódicas.
    ((JobScheduler) getSystemService(Context.JOB_SCHEDULER_SERVICE)).schedule(
        new JobInfo.Builder(2, new ComponentName(this, Revisor.class))
            .setMinimumLatency(60000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
  }

  @Override protected void onResume() {
    super.onResume();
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
    @JavascriptInterface public void limpiarAvisos() {
      ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancelAll();
    }
    @JavascriptInterface public void notificar(String id, String titulo, String texto) { Avisos.mostrar(MainActivity.this, id, titulo, texto); }
    @JavascriptInterface public boolean notificacionesActivas() {
      return ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
    }
    @JavascriptInterface public void ajustesNotificaciones() {
      try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { }
    }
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
