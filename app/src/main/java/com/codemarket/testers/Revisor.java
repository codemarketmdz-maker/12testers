package com.codemarket.testers;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Cada pocas horas: avisa si una app reservada ya abrió la prueba, y recuerda una vez por día abrir las apps. */
public class Revisor extends JobService {
  @Override public boolean onStartJob(final JobParameters p) {
    new Thread(new Runnable() { public void run() {
      try { mensajes(); } catch (Exception e) { }
      try { revisar(); } catch (Exception e) { }
      try { versionNueva(); } catch (Exception e) { }
      jobFinished(p, false);
    }}).start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return false; }

  /** Avisa una vez por cada versión nueva publicada en GitHub (no se usa en la versión de Play). */
  private void versionNueva() throws Exception {
    String repo = getString(R.string.repo);
    if (repo.isEmpty()) return;
    JSONObject d = leer("https://api.github.com/repos/" + repo + "/releases/latest");
    if (d == null) return;
    String tag = d.getString("tag_name");
    int n = Integer.parseInt(tag.substring(1).split("[.]")[0]);
    SharedPreferences s = getSharedPreferences("t", 0);
    if (n > getPackageManager().getPackageInfo(getPackageName(), 0).versionCode && s.getInt("version_avisada", 0) != n) {
      avisar(3, "Hay una versión nueva", "Abrí 12Testers para descargarla.");
      s.edit().putInt("version_avisada", n).apply();
    }
  }

  /** Muestra como notificación cada aviso pendiente (mensajes de chat) y después lo borra. */
  private void mensajes() throws Exception {
    SharedPreferences s = getSharedPreferences("t", 0);
    String proyecto = s.getString("proyecto", ""), clave = s.getString("clave", ""),
        uid = s.getString("uid", ""), renovacion = s.getString("renovacion", "");
    if (uid.isEmpty() || renovacion.isEmpty()) return;
    String r = pedir("https://securetoken.googleapis.com/v1/token?key=" + clave, "POST", null,
        "application/x-www-form-urlencoded", "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(renovacion, "UTF-8"));
    if (r == null) return;
    String sesion = new JSONObject(r).getString("id_token");
    String base = "https://firestore.googleapis.com/v1/";
    // Suma solo el día de las apps usadas 1 minuto, aunque no se abra 12Testers.
    JSONArray pruebas = new JSONArray(s.getString("pruebas", "[]"));
    for (int i = 0; i < pruebas.length(); i++) {
      JSONObject p = pruebas.getJSONObject(i);
      String clavedia = "dia_" + p.getString("id");
      if (s.getLong(clavedia, 0) == Uso.dia() || Uso.segundos(this, p.getString("paquete")) < 60) continue;
      String doc = base + "projects/" + proyecto + "/databases/(default)/documents/inscripciones/" + p.getString("id") + "/dias?documentId=" + Uso.dia();
      if (pedir(doc, "POST", sesion, "application/json", "{\"fields\":{\"v\":{\"stringValue\":\"uso\"}}}") != null)
        s.edit().putLong(clavedia, Uso.dia()).apply();
    }
    JSONObject consulta = new JSONObject().put("structuredQuery", new JSONObject()
        .put("from", new JSONArray().put(new JSONObject().put("collectionId", "avisos")))
        .put("where", new JSONObject().put("fieldFilter", new JSONObject()
            .put("field", new JSONObject().put("fieldPath", "para")).put("op", "EQUAL")
            .put("value", new JSONObject().put("stringValue", uid))))
        .put("limit", 30));
    r = pedir(base + "projects/" + proyecto + "/databases/(default)/documents:runQuery", "POST", sesion, "application/json", consulta.toString());
    if (r == null) return;
    JSONArray filas = new JSONArray(r);
    for (int i = 0; i < filas.length(); i++) {
      JSONObject d = filas.getJSONObject(i).optJSONObject("document");
      if (d == null) continue;
      JSONObject f = d.getJSONObject("fields");
      String nombre = d.getString("name");
      Avisos.mostrar(this, nombre.substring(nombre.lastIndexOf('/') + 1), texto(f, "quien") + " · " + texto(f, "app"), texto(f, "texto"));
    }
  }

  private static String texto(JSONObject f, String campo) throws Exception {
    return f.getJSONObject(campo).optString("stringValue");
  }

  private String pedir(String direccion, String metodo, String sesion, String tipo, String cuerpo) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(direccion).openConnection();
    c.setConnectTimeout(10000);
    c.setReadTimeout(10000);
    c.setRequestMethod(metodo);
    if (sesion != null) c.setRequestProperty("Authorization", "Bearer " + sesion);
    if (cuerpo != null) {
      c.setDoOutput(true);
      c.setRequestProperty("Content-Type", tipo);
      OutputStream o = c.getOutputStream();
      o.write(cuerpo.getBytes("UTF-8"));
      o.close();
    }
    if (c.getResponseCode() != 200) return null;
    StringBuilder t = new StringBuilder();
    BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
    for (String l; (l = r.readLine()) != null; ) t.append(l);
    r.close();
    return t.toString();
  }

  private JSONObject leer(String direccion) throws Exception {
    HttpURLConnection c = (HttpURLConnection) new URL(direccion).openConnection();
    c.setConnectTimeout(10000);
    c.setReadTimeout(10000);
    if (c.getResponseCode() != 200) return null;
    StringBuilder t = new StringBuilder();
    BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
    for (String l; (l = r.readLine()) != null; ) t.append(l);
    r.close();
    return new JSONObject(t.toString());
  }

  private void revisar() throws Exception {
    SharedPreferences s = getSharedPreferences("t", 0);
    String proyecto = s.getString("proyecto", ""), clave = s.getString("clave", "");
    JSONArray esperando = new JSONArray(s.getString("esperando", "[]"));
    for (int i = 0; i < esperando.length(); i++) {
      String id = esperando.getString(i);
      if (s.getBoolean("avisada_" + id, false) || proyecto.isEmpty()) continue;
      HttpURLConnection c = (HttpURLConnection) new URL("https://firestore.googleapis.com/v1/projects/" + proyecto
          + "/databases/(default)/documents/apps/" + id + "?key=" + clave).openConnection();
      c.setConnectTimeout(10000);
      c.setReadTimeout(10000);
      if (c.getResponseCode() != 200) continue;
      StringBuilder t = new StringBuilder();
      BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
      for (String l; (l = r.readLine()) != null; ) t.append(l);
      r.close();
      JSONObject f = new JSONObject(t.toString()).getJSONObject("fields");
      if ("abierta".equals(f.getJSONObject("estado").getString("stringValue"))) {
        avisar(id.hashCode(), "Ya podés probar " + f.getJSONObject("nombre").getString("stringValue"), "Entrá y aceptá la invitación.");
        s.edit().putBoolean("avisada_" + id, true).apply();
      }
    }
    Calendar h = Calendar.getInstance();
    int hoy = h.get(Calendar.YEAR) * 1000 + h.get(Calendar.DAY_OF_YEAR);
    if (s.getInt("activas", 0) > 0 && h.get(Calendar.HOUR_OF_DAY) >= 17 && h.get(Calendar.HOUR_OF_DAY) < 23 && s.getInt("recordado", 0) != hoy) {
      avisar(2, "Tus pruebas de hoy", "Abrí las apps que estás probando para sumar el día.");
      s.edit().putInt("recordado", hoy).apply();
    }
  }

  private void avisar(int id, String titulo, String texto) {
    NotificationManager n = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    Notification.Builder b;
    if (Build.VERSION.SDK_INT >= 26) {
      n.createNotificationChannel(new NotificationChannel("avisos", "Avisos", NotificationManager.IMPORTANCE_DEFAULT));
      b = new Notification.Builder(this, "avisos");
    } else b = new Notification.Builder(this);
    PendingIntent pi = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    n.notify(id, b.setSmallIcon(R.drawable.aviso).setContentTitle(titulo).setContentText(texto).setContentIntent(pi).setAutoCancel(true).build());
  }
}
